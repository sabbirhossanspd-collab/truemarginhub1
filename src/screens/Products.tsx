import { useCallback, useEffect, useState } from 'react'
import { Edit3, Package, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Card, CardHeader, EmptyState, Skeleton, TextField, cx } from '../components/ui'
import { Modal } from '../components/overlay'
import { PageHeader } from '../components/Shell'
import { useApp } from '../store'
import { useTranslation } from '../lib/i18n'
import { fmtBDT } from '../data'
import { productsApi, type ProductRecord } from '../lib/api'

export function Products() {
  const { toast } = useApp()
  const { t } = useTranslation()
  const [products, setProducts] = useState<ProductRecord[]>([])
  const [loading, setLoading] = useState(true)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ProductRecord | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [sku, setSku] = useState('')
  const [sellingPrice, setSellingPrice] = useState('')
  const [cogs, setCogs] = useState('')
  const [packagingCost, setPackagingCost] = useState('45')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await productsApi.list()
      setProducts(res.products)
    } catch (err) {
      toast({
        title: t('products.loadFailedToast'),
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

  const openCreate = () => {
    setEditing(null)
    setName('')
    setSku('')
    setSellingPrice('')
    setCogs('')
    setPackagingCost('45')
    setFormError(null)
    setModalOpen(true)
  }

  const openEdit = (p: ProductRecord) => {
    setEditing(p)
    setName(p.name)
    setSku(p.sku)
    setSellingPrice(String(p.sellingPrice))
    setCogs(String(p.cogs))
    setPackagingCost(String(p.packagingCost))
    setFormError(null)
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSaving(true)
    try {
      const payload = {
        name: name.trim(),
        sku: sku.trim().toUpperCase(),
        sellingPrice: Number(sellingPrice),
        cogs: Number(cogs),
        packagingCost: Number(packagingCost || 0),
      }
      if (editing) {
        const res = await productsApi.update(editing.id, payload)
        setProducts((prev) => prev.map((p) => (p.id === editing.id ? res.product : p)))
        toast({ title: t('products.updatedToast'), body: `${res.product.name} (${res.product.sku})` })
      } else {
        const res = await productsApi.create(payload)
        setProducts((prev) => [res.product, ...prev])
        toast({ title: t('products.addedToast'), body: `${res.product.name} (${res.product.sku})` })
      }
      setModalOpen(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t('products.saveFailedDefault'))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (p: ProductRecord) => {
    try {
      await productsApi.remove(p.id)
      setProducts((prev) => prev.filter((item) => item.id !== p.id))
      toast({ title: t('products.deletedToast'), body: t('products.deletedBody', { name: p.name }), tone: 'info' })
    } catch (err) {
      toast({
        title: t('products.deleteFailedToast'),
        body: err instanceof Error ? err.message : t('products.deleteFailedDefault'),
        tone: 'warning',
      })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('products.pageTitle')}
        description={t('products.pageDesc')}
        meta={<Badge color="#7567F8">{t('products.skusBadge', { count: products.length })}</Badge>}
        actions={
          <Button variant="primary" onClick={openCreate}>
            <Plus className="size-4" /> {t('products.addProductBtn')}
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <CardHeader
          icon={<Package className="size-5 text-primary-hi" />}
          title={t('products.registryTitle')}
          subtitle={t('products.registryDesc')}
        />

        {loading ? (
          <div className="space-y-2 p-5">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <EmptyState
            icon={<Package className="size-5" />}
            title={t('products.emptyTitle')}
            body={t('products.emptyBody')}
            action={
              <Button variant="primary" onClick={openCreate}>
                <Plus className="size-4" /> {t('products.addFirstBtn')}
              </Button>
            }
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-body">
              <thead>
                <tr className="border-y border-line bg-white/[0.015] text-meta text-subtle">
                  <th className="px-5 py-3 font-medium">{t('products.thProductName')}</th>
                  <th className="px-3 py-3 font-medium">{t('products.thSku')}</th>
                  <th className="px-3 py-3 text-right font-medium">{t('products.thSellingPrice')}</th>
                  <th className="px-3 py-3 text-right font-medium">{t('products.thCogs')}</th>
                  <th className="px-3 py-3 text-right font-medium">{t('products.thPackaging')}</th>
                  <th className="px-3 py-3 text-right font-medium">{t('products.thUnitMargin')}</th>
                  <th className="px-5 py-3 text-right font-medium">{t('products.thActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {products.map((item) => {
                  const unitMargin = item.sellingPrice - item.cogs - item.packagingCost
                  const marginPct = item.sellingPrice > 0 ? Math.round((unitMargin / item.sellingPrice) * 1000) / 10 : 0
                  return (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-3.5 font-medium text-fg">{item.name}</td>
                      <td className="px-3 py-3.5 font-mono text-meta text-primary-hi">{item.sku}</td>
                      <td className="px-3 py-3.5 text-right tabular text-fg">{fmtBDT(item.sellingPrice)}</td>
                      <td className="px-3 py-3.5 text-right tabular text-muted">{fmtBDT(item.cogs)}</td>
                      <td className="px-3 py-3.5 text-right tabular text-muted">{fmtBDT(item.packagingCost)}</td>
                      <td className={cx('px-3 py-3.5 text-right font-semibold tabular', unitMargin >= 0 ? 'text-success' : 'text-danger')}>
                        {fmtBDT(unitMargin)} <span className="text-micro text-subtle">({marginPct}%)</span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEdit(item)}>
                            <Edit3 className="size-3.5" /> {t('common.edit')}
                          </Button>
                          <Button size="sm" variant="ghost" className="text-danger hover:text-danger" onClick={() => void handleDelete(item)}>
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t('products.editModalTitle', { sku: editing.sku }) : t('products.addModalTitle')}
        description={t('products.modalDesc')}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-control border border-danger/35 bg-danger/10 px-3 py-2 text-meta text-danger">
              {formError}
            </div>
          )}

          <TextField
            label={t('products.fieldNameLabel')}
            placeholder={t('products.fieldNamePlaceholder')}
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />

          <TextField
            label={t('products.fieldSkuLabel')}
            placeholder={t('products.fieldSkuPlaceholder')}
            required
            value={sku}
            onChange={(e) => setSku(e.target.value)}
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <TextField
              label={t('products.fieldSellingLabel')}
              type="number"
              min="0"
              step="0.01"
              required
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
            />
            <TextField
              label={t('products.fieldCogsLabel')}
              type="number"
              min="0"
              step="0.01"
              required
              value={cogs}
              onChange={(e) => setCogs(e.target.value)}
            />
            <TextField
              label={t('products.fieldPkgLabel')}
              type="number"
              min="0"
              step="0.01"
              required
              value={packagingCost}
              onChange={(e) => setPackagingCost(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-line">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editing ? t('products.saveChangesBtn') : t('products.createProductBtn')}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
