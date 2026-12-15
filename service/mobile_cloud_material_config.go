package service

import (
	"encoding/base64"
	"errors"
	"strconv"
	"strings"
	"unicode"

	"github.com/QuantumNous/new-api/common"
	"github.com/QuantumNous/new-api/model"
	"gorm.io/gorm"
)

const MobileCloudMaterialDefaultEndpoint = "https://ecloud.10086.cn/api/openapi-maas"

var (
	ErrMobileCloudMaterialConfig = errors.New("mobile cloud material configuration could not be read or saved")
	ErrMobileCloudMaterialInput  = errors.New("select an enabled channel and enter a valid HTTPS MaaS endpoint, AccessKey, SecretKey and Pool-Id; blank keys only preserve existing credentials")
)

type MobileCloudMaterialConfiguration struct {
	Enabled            *bool  `json:"enabled,omitempty"`
	ChannelID          int    `json:"channel_id"`
	Endpoint           string `json:"endpoint"`
	AccessKey          string `json:"access_key"`
	SecretKey          string `json:"secret_key"`
	PoolID             string `json:"pool_id"`
	ChannelFingerprint string `json:"channel_fingerprint,omitempty"`
}

type MobileCloudMaterialConfigView struct {
	Enabled                bool   `json:"enabled"`
	Available              bool   `json:"available"`
	Configured             bool   `json:"configured"`
	CredentialsNeedReentry bool   `json:"credentials_need_reentry"`
	Endpoint               string `json:"endpoint"`
	AccessKeyMasked        string `json:"access_key_masked"`
	SecretKeyConfigured    bool   `json:"secret_key_configured"`
	PoolID                 string `json:"pool_id"`
	ChannelID              int    `json:"channel_id"`
	ChannelName            string `json:"channel_name"`
}

func legacyMaterialConfigChannelID(raw string) (int, bool) {
	version, payload, ok := strings.Cut(raw, ".")
	if !ok || (version != "v1" && version != "v2") {
		return 0, false
	}
	var id int
	if version == "v2" {
		binding, encoded, found := strings.Cut(payload, ".")
		parsed, err := strconv.Atoi(binding)
		if !found || err != nil || parsed <= 0 || strconv.Itoa(parsed) != binding {
			return 0, false
		}
		id, payload = parsed, encoded
	}
	if len(payload) > 32768 || strings.ContainsAny(payload, "\r\n") {
		return 0, false
	}
	// The legacy envelope contains a 12-byte nonce and a 16-byte tag; no key is needed to check its shape.
	data, err := base64.StdEncoding.Strict().DecodeString(payload)
	if err != nil || len(data) < 28 {
		return 0, false
	}
	return id, true
}

func decodeMobileCloudMaterialConfig(raw string) (*MobileCloudMaterialConfiguration, error) {
	config := &MobileCloudMaterialConfiguration{Endpoint: MobileCloudMaterialDefaultEndpoint}
	if raw == "" {
		return config, nil
	}
	if common.UnmarshalJsonStr(raw, config) != nil || config.ChannelID <= 0 {
		return nil, ErrMobileCloudMaterialConfig
	}
	return config, nil
}

func GetMobileCloudMaterialConfigView() (*MobileCloudMaterialConfigView, error) {
	view := &MobileCloudMaterialConfigView{Endpoint: MobileCloudMaterialDefaultEndpoint}
	raw, err := model.ReadMobileCloudMaterialConfig()
	if err != nil {
		return nil, ErrMobileCloudMaterialConfig
	}
	view.Available = true
	id, legacy := legacyMaterialConfigChannelID(raw)
	if legacy {
		view.CredentialsNeedReentry = true
		view.ChannelID = id
	} else {
		config, err := decodeMobileCloudMaterialConfig(raw)
		if err != nil {
			return nil, err
		}
		view.Configured = raw != ""
		view.Enabled = config.Enabled == nil || *config.Enabled
		view.ChannelID = config.ChannelID
		view.Endpoint, view.PoolID = config.Endpoint, config.PoolID
		view.SecretKeyConfigured = config.SecretKey != ""
		if config.AccessKey != "" {
			view.AccessKeyMasked = "********"
			if len(config.AccessKey) > 8 {
				view.AccessKeyMasked += config.AccessKey[len(config.AccessKey)-4:]
			}
		}
	}
	if view.ChannelID > 0 {
		var channel model.Channel
		if err := model.DB.Select("id", "name").Where("id = ?", view.ChannelID).Find(&channel).Error; err != nil {
			return nil, ErrMobileCloudMaterialConfig
		}
		view.ChannelName = channel.Name
	}
	return view, nil
}

func SaveMobileCloudMaterialConfiguration(input MobileCloudMaterialConfiguration) error {
	err := model.UpdateMobileCloudMaterialConfig(func(tx *gorm.DB, raw string) (string, error) {
		var topenRouterConfig model.Option
		if err := tx.Select("value").Where("key = ?", model.TopenRouterMaterialConfigOption).Find(&topenRouterConfig).Error; err != nil {
			return "", err
		}
		id, legacy := legacyMaterialConfigChannelID(raw)
		current := &MobileCloudMaterialConfiguration{ChannelID: id}
		if !legacy {
			var err error
			current, err = decodeMobileCloudMaterialConfig(raw)
			if err != nil {
				return "", err
			}
		}
		if input.Enabled == nil {
			input.Enabled = common.GetPointer(current.Enabled == nil || *current.Enabled)
		}
		for _, field := range []string{input.Endpoint, input.AccessKey, input.SecretKey, input.PoolID} {
			if len(field) > 1024 || strings.IndexFunc(field, unicode.IsControl) >= 0 || (field != "" && strings.TrimSpace(field) == "") {
				return "", ErrMobileCloudMaterialInput
			}
		}
		if input.AccessKey == "" {
			input.AccessKey = current.AccessKey
		}
		if input.SecretKey == "" {
			input.SecretKey = current.SecretKey
		}
		if input.ChannelID == 0 {
			input.ChannelID = current.ChannelID
		}
		if input.ChannelID <= 0 {
			return "", ErrMobileCloudMaterialInput
		}
		otherID, legacy := legacyMaterialConfigChannelID(topenRouterConfig.Value)
		if !legacy {
			other, err := decodeTopenRouterMaterialConfig(topenRouterConfig.Value)
			if err != nil {
				return "", err
			}
			otherID = other.ChannelID
		}
		if otherID == input.ChannelID {
			return "", ErrMobileCloudMaterialInput
		}
		var channel model.Channel
		if err := tx.Where("id = ? AND status = ?", input.ChannelID, 1).First(&channel).Error; err != nil {
			return "", ErrMobileCloudMaterialInput
		}
		if channel.ChannelInfo.IsMultiKey {
			return "", ErrMobileCloudMaterialInput
		}
		input.ChannelFingerprint = MobileCloudVideoChannelFingerprint(&channel)
		input.Endpoint = strings.TrimSpace(input.Endpoint)
		input.PoolID = strings.TrimSpace(input.PoolID)
		if _, err := NewMobileCloudMaterialClient(input.Endpoint, input.AccessKey, input.SecretKey, input.PoolID); err != nil {
			return "", ErrMobileCloudMaterialInput
		}
		encoded, err := common.Marshal(input)
		if err != nil {
			return "", ErrMobileCloudMaterialConfig
		}
		return string(encoded), nil
	})
	if err != nil && !errors.Is(err, ErrMobileCloudMaterialInput) {
		return ErrMobileCloudMaterialConfig
	}
	return err
}

func LoadMobileCloudMaterialConfiguration() (*MobileCloudMaterialConfiguration, error) {
	raw, err := model.ReadMobileCloudMaterialConfig()
	if err != nil {
		return nil, ErrMobileCloudMaterialConfig
	}
	if raw == "" {
		return nil, ErrMobileCloudMaterialConfig
	}
	return decodeMobileCloudMaterialConfig(raw)
}

func LoadMobileCloudMaterialClient() (*MobileCloudMaterialClient, error) {
	config, err := LoadMobileCloudMaterialConfiguration()
	if err != nil {
		return nil, err
	}
	client, err := NewMobileCloudMaterialClient(config.Endpoint, config.AccessKey, config.SecretKey, config.PoolID)
	if err != nil {
		return nil, ErrMobileCloudMaterialConfig
	}
	return client, nil
}
