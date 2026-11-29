import { useCallback, useEffect, useState } from 'react'
import { Megaphone, Plus, Trash2, Wallet } from 'lucide-react'
import { Badge, Button, Card, CardHeader, EmptyState, MetricCard, Skeleton, TextField } from '../components/ui'
import { PageHeader } from '../components/Shell'
import { useApp } from '../store'
import { fmtBDT } from '../data'
import { expensesApi, type ExpenseCategory, type ExpenseRecord } from '../lib/api'

export function Expenses() {
  const { toast } = useApp()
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
        title: 'Failed to load expenses',
        body: err instanceof Error ? err.message : 'Unknown error',
        tone: 'warning',
      })
    } finally {
      setLoading(false)
    }
  }, [toast])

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
      toast({ title: 'Expense logged', body: `${fmtBDT(res.expense.amount)} added to ledger.` })
    } catch (err) {
      toast({
        title: 'Could not log expense',
        body: err instanceof Error ? err.message : 'Unknown error',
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
      toast({ title: 'Expense deleted', body: `${exp.title} removed.`, tone: 'info' })
    } catch (err) {
      toast({
        title: 'Delete failed',
        body: err instanceof Error ? err.message : 'Unknown error',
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
        title="Ad Spend & Operational Expenses"
        description="Log daily Meta ad spend and fixed operational costs (rent, salaries, utilities) to calculate True Net Margin."
        meta={<Badge color="#4E9BFF">{expenses.length} Entries</Badge>}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <MetricCard label="Meta Ad Spend" icon={<Megaphone className="size-5" />} value={fmtBDT(adSpendTotal)} foot="Deducted directly in True Margin Waterfall" />
        <MetricCard label="Fixed Operational Costs" icon={<Wallet className="size-5" />} iconColor="#F4B860" value={fmtBDT(fixedTotal)} foot="Rent, salaries, packaging overhead" />
        <MetricCard label="Other Expenses" icon={<Wallet className="size-5" />} iconColor="#929DB0" value={fmtBDT(otherTotal)} foot="Miscellaneous business expenses" />
      </div>

      {/* Inline Quick Log Form */}
      <Card className="p-5">
        <CardHeader className="px-0 pt-0" title="Log Ad Spend or Fixed Cost" subtitle="Entries immediately reflect in your True Margin Dashboard" />
        <form onSubmit={handleAdd} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
          <TextField
            label="Date"
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />

          <label className="block">
            <span className="mb-1.5 block text-meta font-medium text-muted">Category</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="h-11 w-full rounded-control border border-line bg-bg/70 px-3 text-[14px] text-fg focus:border-primary/60 focus:outline-none"
            >
              <option value="AD_SPEND">Meta Ad Spend</option>
              <option value="FIXED">Fixed Operational</option>
              <option value="OTHER">Other Expense</option>
            </select>
          </label>

          <TextField
            label="Amount (৳)"
            type="number"
            min="1"
            step="0.01"
            placeholder="e.g. 4500"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />

          <TextField
            label="Note / Campaign Name"
            placeholder="e.g. Eid Saree Campaign"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />

          <Button type="submit" variant="primary" size="lg" loading={saving} className="w-full">
            <Plus className="size-4" /> Log Expense
          </Button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="Expense Ledger" subtitle="All recorded Meta ad spend and operational costs" />
        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : expenses.length === 0 ? (
          <EmptyState
            icon={<Wallet className="size-5" />}
            title="No expenses logged yet"
            body="Use the form above to log your daily Meta ad spend or monthly fixed costs."
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-body">
              <thead>
                <tr className="border-y border-line bg-white/[0.015] text-meta text-subtle">
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-3 py-3 font-medium">Title / Note</th>
                  <th className="px-3 py-3 font-medium">Category</th>
                  <th className="px-3 py-3 text-right font-medium">Amount</th>
                  <th className="px-5 py-3 text-right font-medium">Action</th>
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
                        {e.category === 'AD_SPEND' ? 'Meta Ad Spend' : e.category === 'FIXED' ? 'Fixed Operational' : 'Other'}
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
