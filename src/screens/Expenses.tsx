import { useCallback, useEffect, useState } from 'react'
import { Megaphone, Plus, Trash2, Wallet } from 'lucide-react'
import { Badge, Button, Card, CardHeader, EmptyState, MetricCard, Skeleton, TextField } from '../components/ui'
import { PageHeader } from '../components/Shell'
import { useApp } from '../store'
import { useTranslation } from '../lib/i18n'
import { fmtBDT } from '../data'
import { expensesApi, type ExpenseCategory, type ExpenseRecord } from '../lib/api'

export function Expenses() {
  const { toast } = useApp()
  const { t } = useTranslation()
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [category, setCategory] = useState<ExpenseCategory>('AD_SPEND')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await expensesApi.list()
      setExpenses(res.expenses)
    } catch (err) {
      toast({
        title: t('expenses.toastLoadFailed'),
        body: err instanceof Error ? err.message : t('common.unknownError'),
        tone: 'warning',
      })
    } finally {
      setLoading(false)
    }
  }, [t, toast])

  useEffect(() => {
    void load()
  }, [load])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) return
    setSaving(true)
    try {
      const res = await expensesApi.create({
        date,
        category,
        amount: Number(amount),
        title: note.trim() || undefined,
        note: note.trim() || undefined,
      })
      setExpenses((prev) => [res.expense, ...prev])
      setAmount('')
      setNote('')
      toast({
        title: t('expenses.toastLogged'),
        body: t('expenses.toastLoggedBody', { amount: fmtBDT(res.expense.amount) }),
      })
    } catch (err) {
      toast({
        title: t('expenses.toastLogFailed'),
        body: err instanceof Error ? err.message : t('common.unknownError'),
        tone: 'warning',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (exp: ExpenseRecord) => {
    try {
      await expensesApi.remove(exp.id)
      setExpenses((prev) => prev.filter((item) => item.id !== exp.id))
      toast({
        title: t('expenses.toastRemoved'),
        body: t('expenses.toastRemovedBody', { title: exp.title }),
        tone: 'info',
      })
    } catch (err) {
      toast({
        title: t('expenses.toastRemoveFailed'),
        body: err instanceof Error ? err.message : t('common.unknownError'),
        tone: 'warning',
      })
    }
  }

  const adSpendTotal = expenses.filter((e) => e.category === 'AD_SPEND').reduce((a, b) => a + b.amount, 0)
  const fixedTotal = expenses.filter((e) => e.category === 'FIXED').reduce((a, b) => a + b.amount, 0)
  const otherTotal = expenses.filter((e) => e.category === 'OTHER').reduce((a, b) => a + b.amount, 0)

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('expenses.pageTitle')}
        description={t('expenses.pageDesc')}
        meta={<Badge color="#4E9BFF">{t('expenses.entriesBadge', { count: expenses.length })}</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard
          label={t('expenses.kpiAdSpendLabel')}
          icon={<Megaphone className="size-5" />}
          value={fmtBDT(adSpendTotal)}
          foot={t('expenses.kpiAdSpendFoot')}
        />
        <MetricCard
          label={t('expenses.kpiFixedLabel')}
          icon={<Wallet className="size-5" />}
          iconColor="#F4B860"
          value={fmtBDT(fixedTotal)}
          foot={t('expenses.kpiFixedFoot')}
        />
        <MetricCard
          label={t('expenses.kpiOtherLabel')}
          icon={<Wallet className="size-5" />}
          iconColor="#929DB0"
          value={fmtBDT(otherTotal)}
          foot={t('expenses.kpiOtherFoot')}
        />
      </div>

      {/* Inline Quick Log Form */}
      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title={t('expenses.logTitle')} subtitle={t('expenses.logDesc')} />
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <TextField
            label={t('expenses.fieldDate')}
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <label className="block">
            <span className="mb-1.5 block text-meta font-medium text-muted">{t('expenses.fieldCategory')}</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="h-11 w-full rounded-control border border-line bg-bg/70 px-3 text-[14px] text-fg focus:border-primary/60 focus:outline-none"
            >
              <option value="AD_SPEND">{t('expenses.catAdSpend')}</option>
              <option value="FIXED">{t('expenses.catFixed')}</option>
              <option value="OTHER">{t('expenses.catOther')}</option>
            </select>
          </label>

          <TextField
            label={t('expenses.fieldAmount')}
            type="number"
            min="1"
            step="0.01"
            placeholder={t('expenses.amountPlaceholder')}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <TextField
            label={t('expenses.fieldNotes')}
            placeholder={t('expenses.notesPlaceholder')}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <Button type="submit" variant="primary" size="lg" loading={saving} className="w-full">
            <Plus className="size-4" /> {t('expenses.logExpenseBtn')}
          </Button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title={t('expenses.ledgerTitle')} subtitle={t('expenses.ledgerDesc')} />
        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : expenses.length === 0 ? (
          <EmptyState
            icon={<Wallet className="size-5" />}
            title={t('expenses.emptyTitle')}
            body={t('expenses.emptyBody')}
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-body">
              <thead>
                <tr className="border-y border-line bg-white/[0.015] text-meta text-subtle">
                  <th className="px-5 py-3 font-medium">{t('expenses.thDate')}</th>
                  <th className="px-3 py-3 font-medium">{t('expenses.thNote')}</th>
                  <th className="px-3 py-3 font-medium">{t('expenses.thCategory')}</th>
                  <th className="px-3 py-3 text-right font-medium">{t('expenses.thAmount')}</th>
                  <th className="px-5 py-3 text-right font-medium">{t('expenses.thAction')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {expenses.map((e) => (
                  <tr key={e.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-3.5 text-muted whitespace-nowrap">
                      {new Date(e.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </td>
                    <td className="px-3 py-3.5 font-medium text-fg">{e.title}</td>
                    <td className="px-3 py-3.5">
                      <Badge color={e.category === 'AD_SPEND' ? '#7567F8' : e.category === 'FIXED' ? '#F4B860' : '#929DB0'}>
                        {e.category === 'AD_SPEND'
                          ? t('expenses.badgeAdSpend')
                          : e.category === 'FIXED'
                            ? t('expenses.badgeFixed')
                            : t('expenses.badgeOther')}
                      </Badge>
                    </td>
                    <td className="px-3 py-3.5 text-right font-semibold tabular text-fg">{fmtBDT(e.amount)}</td>
                    <td className="px-5 py-3.5 text-right">
                      <Button size="sm" variant="ghost" className="text-danger hover:text-danger" onClick={() => void handleDelete(e)}>
                        <Trash2 className="size-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
