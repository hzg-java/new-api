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
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it } from 'vitest'

import { apiDocument } from '../api-document'
import { DocsContent } from '../content'

afterEach(() => {
  cleanup()
  window.history.replaceState(null, '', '/docs')
})

it('switches the active interface without stacking all six interfaces', async () => {
  const user = userEvent.setup()
  render(<DocsContent />)
  const nav = screen.getByRole('navigation', { name: 'Docs' })
  expect(within(nav).getAllByRole('button')).toHaveLength(6)
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
    '文本对话接口'
  )
  const create = within(nav).getByRole('button', { name: /创建任务/ })
  await user.click(create)
  const article = screen.getByRole('article')
  expect(within(article).getByRole('heading', { level: 2 })).toHaveTextContent(
    '创建任务'
  )
  expect(within(nav).getByText('火山引擎 Seedance')).toBeInTheDocument()
  expect(within(article).getByText('火山引擎 Seedance')).toBeInTheDocument()
  expect(article).toHaveTextContent('omni_reference_task_type')
  expect(create).toHaveAttribute('aria-current', 'page')
  expect(
    screen.queryByRole('heading', { name: /文本对话接口/ })
  ).not.toBeInTheDocument()
})

it('mobile interface selection preserves download caveats and synchronizes navigation', async () => {
  const user = userEvent.setup()
  render(<DocsContent />)
  const select = screen.getByRole('combobox', { name: 'Docs' })
  await user.selectOptions(
    select,
    within(select).getByRole('option', {
      name: /火山引擎 Seedance.*视频下载说明/,
    })
  )
  expect(screen.getByRole('article')).toHaveTextContent(
    '没有额外的 /content 视频下载路径'
  )
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
    '视频下载说明'
  )
  expect(window.location.hash).toBe('#api-section-6')
})

it('restores a linked interface and falls back for unknown hashes', () => {
  window.history.replaceState(null, '', '/docs#api-section-3')
  const first = render(<DocsContent />)
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
    '图像编辑接口'
  )
  first.unmount()
  window.history.replaceState(null, '', '/docs#unknown')
  render(<DocsContent />)
  expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
    '文本对话接口'
  )
})

it('keeps table headers and short fields unwrapped while descriptions can wrap', () => {
  render(<DocsContent />)
  for (const table of screen.getAllByRole('table')) {
    expect(table.parentElement).toHaveClass('[&_th]:whitespace-nowrap')
    expect(table.parentElement).toHaveClass(
      '[&_td:not(:last-child)]:whitespace-nowrap'
    )
    expect(table.parentElement).toHaveClass('[&_td:last-child]:min-w-64')
    expect(table.parentElement).toHaveClass('[&_table]:overflow-x-auto')
  }
})

it.each([
  ['api-section-1', 0.01234],
  ['api-section-2', 0.25],
  ['api-section-3', 0.18],
] as const)(
  'shows the billing field and numeric example in %s',
  (section, amount) => {
    window.history.replaceState(null, '', `/docs#${section}`)
    render(<DocsContent />)
    const article = screen.getByRole('article')
    const row = within(article).getByRole('row', { name: /usage\.billing/ })
    expect(row).toHaveTextContent('number')
    expect(row).toHaveTextContent('人民币元（CNY）')
    const example = [...article.querySelectorAll('pre')].find((element) =>
      element.textContent?.startsWith('{')
    )
    expect(JSON.parse(example?.textContent ?? '{}').usage.billing).toBe(amount)
  }
)

it('keeps video submission examples on the platform endpoint', () => {
  window.history.replaceState(null, '', '/docs#api-section-4')
  render(<DocsContent />)
  const article = screen.getByRole('article')
  const examples = [...article.querySelectorAll('pre')].filter((element) =>
    element.textContent?.startsWith('curl ')
  )
  expect(examples).toHaveLength(2)
  for (const example of examples) {
    expect(example.textContent).toContain(
      'curl https://www.zongsiai.vip/v1/contents/generations/tasks'
    )
    expect(example.textContent).toContain('Bearer $OPENAI_API_KEY')
    const body = /-d '([\s\S]+)'/.exec(example.textContent ?? '')?.[1]
    expect(JSON.parse(body ?? '').usage).toBeUndefined()
  }
})

it('shows final billing and a cURL query for the platform task ID', () => {
  window.history.replaceState(null, '', '/docs#api-section-5')
  render(<DocsContent />)
  const article = screen.getByRole('article')
  const row = within(article).getByRole('row', { name: /usage\.billing/ })
  expect(row).toHaveTextContent('number')
  expect(row).toHaveTextContent('人民币元（CNY）')
  expect(article).toHaveTextContent(
    'curl "https://www.zongsiai.vip/v1/contents/generations/tasks/$VIDEO_TASK_ID"'
  )
})

it('keeps every documented JSON response parseable', () => {
  for (const match of apiDocument.matchAll(/```json\n([\s\S]*?)```/g)) {
    expect(() => JSON.parse(match[1])).not.toThrow()
  }
})

it('copies an executable example while preserving the API key placeholder', async () => {
  const user = userEvent.setup()
  render(<DocsContent />)
  await user.click(
    screen
      .getAllByRole('button', { name: 'Copy to clipboard' })
      .at(-1) as HTMLElement
  )
  const copied = await navigator.clipboard.readText()
  expect(copied).toContain('curl https://www.zongsiai.vip/v1/chat/completions')
  expect(copied).toContain('Bearer $OPENAI_API_KEY')
  expect(copied).not.toContain('```')
})
