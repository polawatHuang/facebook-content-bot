import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Copy, Clock, TrendingUp, Loader2, CheckCircle } from 'lucide-react'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { Label } from '../components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs'
import { invoke } from '../lib/utils'
import { toast } from '../components/ui/toaster'
import type { AIGenerateResult, SmartPostingTime } from '../lib/ipc-types'

const TONES = ['Professional', 'Friendly', 'Casual', 'Urgent', 'Inspirational', 'Humorous', 'Educational']
const BUSINESS_TYPES = ['E-commerce', 'Restaurant', 'Retail', 'Service', 'Healthcare', 'Education', 'Tech', 'Real Estate', 'Travel', 'Other']

interface FormValues {
  product: string
  businessType: string
  keywords: string
  tone: string
}

export default function AIAssistant() {
  const { register, handleSubmit, setValue, watch } = useForm<FormValues>({
    defaultValues: { product: '', businessType: 'E-commerce', keywords: '', tone: 'Professional' },
  })
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<AIGenerateResult | null>(null)
  const [postingTimes, setPostingTimes] = useState<SmartPostingTime[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [loadingTimes, setLoadingTimes] = useState(false)

  const onSubmit = async (data: FormValues) => {
    setGenerating(true)
    try {
      const res = await invoke<AIGenerateResult>('ai:generate', {
        product: data.product,
        businessType: data.businessType,
        keywords: data.keywords.split(',').map((k) => k.trim()).filter(Boolean),
        tone: data.tone,
      })
      setResult(res)
      toast({ type: 'success', title: 'Content generated!' })
    } catch (e) {
      toast({ type: 'error', title: 'Generation failed', description: String(e) })
    } finally {
      setGenerating(false)
    }
  }

  const loadPostingTimes = async () => {
    setLoadingTimes(true)
    try {
      const times = await invoke<SmartPostingTime[]>('ai:posting-times')
      setPostingTimes(times)
    } catch { /* silent */ }
    setLoadingTimes(false)
  }

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
    toast({ type: 'success', title: 'Copied to clipboard' })
  }

  const ResultCard = ({ text, id, label }: { text: string; id: string; label?: string }) => (
    <div className="glass rounded-xl p-4 group hover:border-white/15 transition-all">
      {label && <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">{label}</p>}
      <p className="text-sm text-foreground whitespace-pre-line leading-relaxed">{text}</p>
      <button
        onClick={() => copyToClipboard(text, id)}
        className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
      >
        {copiedId === id ? <CheckCircle className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
        {copiedId === id ? 'Copied!' : 'Copy'}
      </button>
    </div>
  )

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Form */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-lg gradient-bg flex items-center justify-center">
                  <Sparkles className="h-4 w-4 text-white" />
                </div>
                AI Content Generator
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Label className="text-xs">Product / Service *</Label>
                  <Input {...register('product')} placeholder="e.g. Organic Coffee Beans" className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Business Type</Label>
                  <Select value={watch('businessType')} onValueChange={(v) => setValue('businessType', v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {BUSINESS_TYPES.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Keywords (comma separated)</Label>
                  <Input {...register('keywords')} placeholder="healthy, premium, organic" className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Tone</Label>
                  <Select value={watch('tone')} onValueChange={(v) => setValue('tone', v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TONES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full gap-2" disabled={generating}>
                  {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                  {generating ? 'Generating...' : 'Generate Content'}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Smart Posting Times */}
          <Card className="mt-4">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-indigo-400" /> Smart Posting Times</span>
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={loadPostingTimes} disabled={loadingTimes}>
                  {loadingTimes ? <Loader2 className="h-3 w-3 animate-spin" /> : 'Analyze'}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {postingTimes.length === 0 ? (
                <p className="text-xs text-muted-foreground">Click Analyze to get posting time recommendations based on engagement data.</p>
              ) : (
                <div className="space-y-2">
                  {postingTimes.map((time, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg glass">
                      <div>
                        <p className="text-sm font-medium">{time.day}</p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />{time.time}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-green-400 bg-green-400/10 px-2 py-1 rounded-full">
                        {time.engagementBoost}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Results */}
        <div className="lg:col-span-2">
          <AnimatePresence>
            {result ? (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <Tabs defaultValue="captions">
                  <TabsList className="mb-4">
                    <TabsTrigger value="captions">Captions ({result.captions.length})</TabsTrigger>
                    <TabsTrigger value="hooks">Hooks ({result.hooks.length})</TabsTrigger>
                    <TabsTrigger value="ctas">CTAs ({result.ctas.length})</TabsTrigger>
                    <TabsTrigger value="hashtags">Hashtags</TabsTrigger>
                  </TabsList>

                  <TabsContent value="captions" className="space-y-3">
                    {result.captions.map((c, i) => <ResultCard key={i} text={c} id={`caption-${i}`} label={`Option ${i + 1}`} />)}
                  </TabsContent>

                  <TabsContent value="hooks" className="space-y-3">
                    {result.hooks.map((h, i) => <ResultCard key={i} text={h} id={`hook-${i}`} label={`Hook ${i + 1}`} />)}
                    {result.hooks.length === 0 && <p className="text-sm text-muted-foreground">No hooks generated.</p>}
                  </TabsContent>

                  <TabsContent value="ctas" className="space-y-3">
                    {result.ctas.map((c, i) => <ResultCard key={i} text={c} id={`cta-${i}`} label={`CTA ${i + 1}`} />)}
                    {result.ctas.length === 0 && <p className="text-sm text-muted-foreground">No CTAs generated.</p>}
                  </TabsContent>

                  <TabsContent value="hashtags">
                    <div className="glass rounded-xl p-4">
                      <div className="flex flex-wrap gap-2 mb-4">
                        {result.hashtags.map((tag, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-full text-sm bg-indigo-500/15 text-indigo-400 font-medium">
                            {tag.startsWith('#') ? tag : `#${tag}`}
                          </span>
                        ))}
                      </div>
                      <button
                        onClick={() => copyToClipboard(result.hashtags.join(' '), 'hashtags')}
                        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {copiedId === 'hashtags' ? <CheckCircle className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedId === 'hashtags' ? 'Copied!' : 'Copy all hashtags'}
                      </button>
                    </div>
                  </TabsContent>
                </Tabs>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4 min-h-[400px]"
              >
                <div className="w-16 h-16 rounded-2xl gradient-bg flex items-center justify-center opacity-30">
                  <Sparkles className="h-8 w-8 text-white" />
                </div>
                <div className="text-center">
                  <p className="text-base font-medium">AI Content Ready</p>
                  <p className="text-sm">Fill in the form and click Generate to create engaging Facebook content</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
