/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
export const seedanceApiDocument = `## 4. 视频生成接口 · 创建任务 · 火山引擎 Seedance

### 接口说明

向平台提交 Seedance 视频生成任务。请求由平台转发至已配置的 Seedance 渠道，接口地址保持平台统一 API 地址。

### 请求路径

\`\`\`text
POST https://www.zongsiai.vip/v1/contents/generations/tasks
\`\`\`

### 请求头

| 字段 | 值 | 说明 |
| --- | --- | --- |
| \`Content-Type\` | \`application/json\` | 请求体格式 |
| \`Authorization\` | \`Bearer $OPENAI_API_KEY\` | 平台 API 令牌 |

### 请求参数（JSON Body）

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| \`model\` | \`string\` | 是 | 平台配置的 Seedance 模型名，例如 \`seedance-2.5\`；具体可用模型以渠道配置为准。 |
| \`content\` | \`array\` | 是 | 提示内容及参考素材，至少包含一个有效内容项。 |
| \`content[].type\` | \`string\` | 是 | 官方类型包括 \`text\`、\`image_url\`、\`video_url\`、\`audio_url\` 和 Seedance 2.5 的 \`draft_task\`；是否可用取决于平台接入的渠道及模型。 |
| \`content[].text\` | \`string\` | 按类型 | \`type=text\` 时的提示词。可与参考素材组合使用。 |
| \`content[].image_url.url\` | \`string\` | 按类型 | \`type=image_url\` 时的图片地址。平台文生/图生视频示例使用公开 HTTPS 图片 URL。 |
| \`content[].role\` | \`string\` | 视模式 | 素材用途。图片首帧使用 \`first_frame\`，首尾帧分别使用 \`first_frame\` 和 \`last_frame\`，参考图使用 \`reference_image\`；视频和音频分别使用 \`reference_video\`、\`reference_audio\`。 |
| \`content[].video_url.url\` | \`string\` | 按类型 | \`type=video_url\` 时的参考视频地址。 |
| \`content[].audio_url.url\` | \`string\` | 按类型 | \`type=audio_url\` 时的参考音频地址。Seedance 2.5 支持纯音频输入，2.0 需同时提供参考图片或视频。 |
| \`content[].draft_task.id\` | \`string\` | 按类型 | Seedance 2.5 使用已成功的草稿任务生成正式视频；需使用该任务查询返回的任务 ID。 |
| \`omni_reference_task_type\` | \`string\` | 否 | Seedance 2.5 多模态参考模式，可选 \`auto\`、\`reference\`、\`edit\`、\`extend\`。编辑模式要求参考视频时长 4–30 秒、\`ratio=adaptive\`、\`duration=-1\`；续写模式需参考视频且使用 \`ratio=adaptive\`。 |
| \`resolution\` | \`string\` | 否 | 输出分辨率。官方常见值为 \`480p\`、\`720p\`、\`1080p\`；部分标准型号支持 \`4k\`，以具体模型为准。 |
| \`ratio\` | \`string\` | 否 | 画幅比例，默认 \`adaptive\`；可选 \`16:9\`、\`4:3\`、\`1:1\`、\`3:4\`、\`9:16\`、\`21:9\`。Seedance 2.5 首帧及首尾帧模式要求使用 \`adaptive\`。 |
| \`duration\` | \`integer\` | 否 | 视频时长（秒）。官方 Seedance 2.5 支持 4–30 秒，2.0 支持 4–15 秒；官方支持 \`-1\` 自动时长。实际限制和参数透传依平台渠道及模型而异。 |
| \`generate_audio\` | \`boolean\` | 否 | 是否生成音频，官方默认 \`true\`；是否生效依模型支持情况而定。 |
| \`watermark\` | \`boolean\` | 否 | 是否添加水印，官方默认 \`false\`。 |
| \`return_last_frame\` | \`boolean\` | 否 | 是否在任务结果中返回最后一帧图片，官方默认 \`false\`。 |
| \`output_format\` | \`string\` | 否 | Seedance 2.5 系列可选 \`mp4\` 或 \`mov\`，默认 \`mp4\`。 |
| \`draft\` | \`boolean\` | 否 | Seedance 2.5 标准型号支持草稿模式，默认 \`false\`；草稿模式要求 \`resolution=480p\`。 |
| \`priority\` | \`integer\` | 否 | 排队任务优先级，范围 0–9，默认 0；只影响同一 Endpoint 中排队的任务。 |
| \`execution_expires_after\` | \`integer\` | 否 | 任务执行超时秒数，范围 3600–259200，默认 172800。 |
| \`callback_url\` | \`string\` | 否 | 任务状态变化时接收回调的地址；具体回调可用性依平台配置。 |
| \`safety_identifier\` | \`string\` | 否 | 标识最终用户的稳定唯一英文字符串，最长 64 个字符；官方建议使用哈希值。 |
| \`tools\` | \`array\` | 否 | 官方支持的工具项目前包括 \`{ "type": "web_search" }\`；依模型而定。 |

### 参数与素材注意事项

- 请求体中的 \`resolution\`、\`ratio\`、\`duration\`、\`watermark\` 应使用 JSON 字段传入，官方提示词参数校验较弱。
- 画面比例可用 \`adaptive\`、\`16:9\`、\`4:3\`、\`1:1\`、\`3:4\`、\`9:16\`、\`21:9\`。Seedance 2.5 的首帧和首尾帧生成要求 \`adaptive\`。
- 参考素材限制依系列和型号而异：Seedance 2.5 最多 30 张图片、10 段视频、10 段音频；2.5-flash 最多 10/5/5；2.0 最多 9/3/3。参考视频和音频的总时长分别受限于 2.5 的 30 秒或 2.0 的 15 秒。
- 官方素材限制包括：图片单张小于 30 MB、每边 300–6000 像素；视频为 MP4/MOV、H.264/H.265、24–60 fps、单段最多 200 MB；音频 WAV/MP3、单段最多 15 MB。官方请求体最大 64 MB。具体格式限制以对应模型官方说明为准。
- 首帧、首尾帧和多模态参考素材模式不可混用；含真人面部的参考素材有额外限制。平台可用素材类型和地址要求以当前渠道配置为准。
- 请求成功表示任务已创建，并不代表视频已生成。创建接口返回任务 \`id\`，查询接口使用该 ID；普通任务 ID 自创建后保留 7 天。草稿任务 ID 的有效期按官方公告日期区分为 7 天或 14 天。

### 文生视频示例

\`\`\`bash
curl https://www.zongsiai.vip/v1/contents/generations/tasks \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -d '{
    "model": "seedance-2.5",
    "content": [
      {
        "type": "text",
        "text": "一只白色小猫在阳光下的草地上奔跑，镜头平滑跟随"
      }
    ],
    "resolution": "720p",
    "ratio": "16:9",
    "duration": 5,
    "watermark": false
  }'
\`\`\`

### 图生视频示例

\`\`\`bash
curl https://www.zongsiai.vip/v1/contents/generations/tasks \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -d '{
    "model": "seedance-2.5",
    "content": [
      {
        "type": "image_url",
        "role": "first_frame",
        "image_url": {
          "url": "https://example.com/first-frame.png"
        }
      },
      {
        "type": "text",
        "text": "保持画面主体外观一致，镜头缓慢向前推进"
      }
    ],
    "resolution": "720p",
    "ratio": "adaptive",
    "duration": 5
  }'
\`\`\`

## 5. 视频任务查询接口 · 火山引擎 Seedance

### 接口说明

使用创建接口返回的任务 ID 查询生成进度。任务处于 \`queued\` 或 \`running\` 时可继续轮询；进入终态后停止查询。

### 请求路径

\`\`\`text
GET https://www.zongsiai.vip/v1/contents/generations/tasks/{id}
\`\`\`

其中 \`{id}\` 为创建任务返回的任务 ID。

### 请求头

| 字段 | 值 | 说明 |
| --- | --- | --- |
| \`Authorization\` | \`Bearer $OPENAI_API_KEY\` | 平台 API 令牌 |

### 状态与结果字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| \`id\` | \`string\` | 任务 ID |
| \`status\` | \`string\` | \`queued\`（排队中）、\`running\`（生成中）、\`succeeded\`（成功）、\`failed\`（失败）、\`cancelled\`（已取消）或 \`expired\`（执行超时）。 |
| \`content.video_url\` | \`string\` | 任务成功后的视频地址。地址有时效，取到后请尽快下载保存。 |
| \`content.last_frame_url\` | \`string\` | 创建时设置 \`return_last_frame=true\` 且模型支持时返回的末帧图片地址。 |
| \`duration\` | \`number\` | 成功视频的时长（秒）；若创建请求指定 \`frames\`，查询结果可能返回 \`frames\` 而不返回该字段。 |
| \`frames\`、\`framespersecond\` | \`number\` | 视频帧数和帧率；仅在对应字段可用时返回。 |
| \`resolution\`、\`ratio\`、\`output_format\` | \`string\` | 实际分辨率、画幅比例和输出格式。 |
| \`generate_audio\`、\`draft\` | \`boolean\` | 是否包含音频、是否为草稿；字段取决于模型。 |
| \`usage.completion_tokens\`、\`usage.total_tokens\` | \`integer\` | 官方返回的视频生成 Token 用量。 |
| \`usage.billing\` | \`number\` | 本任务实际费用，人民币元（CNY）；未确认时省略。 |
| \`created_at\`、\`updated_at\` | \`integer\` | 创建和最后更新的 Unix 时间戳（秒）。 |
| \`execution_expires_after\` | \`integer\` | 提交后的任务执行超时秒数；超过阈值仍未完成时任务会终止。 |
| \`error.code\`、\`error.message\` | \`string\` | 失败时的错误码和错误说明；成功时通常不返回错误信息。 |

官方任务状态还包括 \`queued\`、\`running\`、\`succeeded\`、\`failed\`、\`cancelled\`、\`expired\`。平台返回字段受接入渠道影响；调用方应以实际响应为准。

### 查询示例

\`\`\`bash
curl "https://www.zongsiai.vip/v1/contents/generations/tasks/$VIDEO_TASK_ID" \\
  -H "Authorization: Bearer $OPENAI_API_KEY"
\`\`\`

### 轮询说明

官方文档未规定固定轮询间隔。建议根据业务设置合理间隔和总超时；任务处于 \`queued\` 或 \`running\` 时继续查询，其他状态停止轮询。失败时查看 \`error.code\` 和 \`error.message\`。

## 6. 视频下载说明 · 火山引擎 Seedance

当查询结果的 \`status\` 为 \`succeeded\` 后，使用 \`content.video_url\` 下载视频。官方返回的视频地址有效期为 24 小时，建议及时保存；Seedance 2.5 视频地址最多支持 100 次下载。

\`\`\`bash
curl -f "$VIDEO_URL" -o output.mp4
\`\`\`

平台没有额外的 \`/content\` 视频下载路径；下载地址以任务查询结果中的 \`content.video_url\` 为准。`
