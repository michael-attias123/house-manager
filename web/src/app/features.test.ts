import { dashboardWidgets, featureForPath, FEATURES, homeSections, moreFeatures, primaryNav } from './features'

describe('feature registry', () => {
  it('has unique ids and paths', () => {
    expect(new Set(FEATURES.map((f) => f.id)).size).toBe(FEATURES.length)
    expect(new Set(FEATURES.map((f) => f.path)).size).toBe(FEATURES.length)
  })

  it('has four feature slots in the bar (with home and "more", five)', () => {
    const nav = primaryNav()
    expect(nav.map((n) => n.key)).toEqual(['shopping', 'money', 'chores'])
    expect(nav.map((n) => n.title)).toEqual(['קניות', 'כסף', 'מטלות'])
    expect(nav[1].tabs?.map((t) => t.to)).toEqual(['/expenses', '/bills'])
  })

  it('lists going out first on the "more" page, then the rest', () => {
    expect(moreFeatures().map((f) => f.id)).toEqual(['going-out', 'prices', 'insights', 'household'])
    expect(FEATURES.find((f) => f.id === 'going-out')?.title).toBe('לאן יוצאים')
    expect(featureForPath('/bills')?.id).toBe('bills')
  })

  it('leads home with the balance, today and the shopping list', () => {
    const Today = () => null
    const sections = homeSections(Today)
    expect(sections.map((s) => s.id)).toEqual(['expenses', 'today', 'shopping', 'insights', 'going-out'])
    expect(sections[1].Widget).toBe(Today)
    // Bills and chores are in "today", not cards of their own.
    expect(dashboardWidgets().map((w) => w.id)).not.toContain('bills')
    expect(dashboardWidgets().map((w) => w.id)).not.toContain('chores')
  })

  it('keeps the admin screen out of the navigation (reached from Settings)', () => {
    expect(primaryNav().map((n) => n.key)).not.toContain('admin')
    expect(primaryNav().flatMap((n) => n.paths)).not.toContain('/admin')
    expect(moreFeatures().map((f) => f.id)).not.toContain('admin')
    expect(featureForPath('/admin')?.SettingsSection).toBeDefined()
  })

  it('has a Settings card for notifications, before the rarely used ones, and no nav entry', () => {
    const sections = FEATURES.filter((f) => f.SettingsSection).map((f) => f.id)
    expect(sections[0]).toBe('notifications')
    expect(primaryNav().map((n) => n.key)).not.toContain('notifications')
    expect(moreFeatures().map((f) => f.id)).not.toContain('notifications')
  })
})
