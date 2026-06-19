import axios from 'axios'
import { getSettingValue } from './settings.service'
import { logger } from '../utils/logger'

interface AIGenerateParams {
  product: string
  businessType: string
  keywords: string[]
  tone: string
  language?: string
}

interface AIGenerateResult {
  captions: string[]
  hooks: string[]
  ctas: string[]
  hashtags: string[]
}

export async function generateContent(params: AIGenerateParams): Promise<AIGenerateResult> {
  const apiKey = await getSettingValue('minimaxApiKey')
  const baseUrl = await getSettingValue('minimaxBaseUrl') || 'https://api.minimax.chat/v1'

  if (!apiKey) {
    throw new Error('Minimax API key not configured. Please set it in Settings.')
  }

  const prompt = buildPrompt(params)

  try {
    const response = await axios.post(
      `${baseUrl}/text/chatcompletion_v2`,
      {
        model: 'abab6.5s-chat',
        messages: [
          {
            role: 'system',
            content: `You are an expert Facebook content creator and social media marketer.
Generate engaging, high-converting Facebook content in ${params.language || 'Thai and English'}.
Always return valid JSON.`,
          },
          { role: 'user', content: prompt },
        ],
        max_tokens: 2000,
        temperature: 0.8,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        timeout: 30000,
      }
    )

    const text = response.data?.choices?.[0]?.message?.content || ''

    try {
      const jsonMatch = text.match(/```json\n?([\s\S]*?)\n?```/) || [null, text]
      const parsed = JSON.parse(jsonMatch[1] || text)
      return {
        captions: parsed.captions || [],
        hooks: parsed.hooks || [],
        ctas: parsed.ctas || [],
        hashtags: parsed.hashtags || [],
      }
    } catch {
      // Fallback: return raw text as captions
      return {
        captions: [text],
        hooks: [],
        ctas: [],
        hashtags: [],
      }
    }
  } catch (err) {
    logger.error('AI generate error:', err)
    throw new Error(
      axios.isAxiosError(err)
        ? `AI API error: ${err.response?.data?.message || err.message}`
        : `AI error: ${err instanceof Error ? err.message : String(err)}`
    )
  }
}

function buildPrompt(params: AIGenerateParams): string {
  return `Generate Facebook marketing content for the following:

Product/Service: ${params.product}
Business Type: ${params.businessType}
Keywords: ${params.keywords.join(', ')}
Tone: ${params.tone}

Return a JSON object with these fields:
{
  "captions": ["caption1", "caption2", "caption3"],
  "hooks": ["hook1", "hook2", "hook3"],
  "ctas": ["cta1", "cta2", "cta3"],
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
}

Guidelines:
- Captions: 2-3 paragraphs, engaging, include emojis
- Hooks: Short punchy opening lines (under 20 words)
- CTAs: Action-oriented calls to action
- Hashtags: Mix of Thai and English relevant hashtags
- Tone: ${params.tone}
`
}

export async function generateSmartPostingTimes(
  pageId?: string
): Promise<Array<{ day: string; time: string; engagementBoost: string }>> {
  // Static recommendations based on general Facebook data
  // In production this would analyze historical post performance
  return [
    { day: 'Wednesday', time: '19:00', engagementBoost: '+35%' },
    { day: 'Friday', time: '18:00', engagementBoost: '+28%' },
    { day: 'Saturday', time: '10:00', engagementBoost: '+22%' },
    { day: 'Tuesday', time: '09:00', engagementBoost: '+18%' },
    { day: 'Thursday', time: '20:00', engagementBoost: '+15%' },
  ]
}
