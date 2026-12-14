{
  const { $, esc, uid, recipe, plan, trip, collection, save, pretty, inRange, range, dates, toast, popup } = K
  const chosen = (b) => trip.override[b.id] ?? inRange(b.date, range())
  const extra = () =>
    Object.entries(collection.selected)
      .filter(([id]) => recipe(id))
      .map(([id, size]) => ({ recipe: id, size }))
  const label = (b) => recipe(b.recipe).title + (b.date ? ' · ' + pretty(b.date) : '')
  const aliases = {
    lime: 'Limes',
    limes: 'Limes',
    'garlic cloves': 'Garlic',
    garlic: 'Garlic',
    'white onions': 'Onions',
    onions: 'Onions',
  }
  function groceries(batches) {
    const map = new Map()
    for (const b of batches) {
      const r = recipe(b.recipe)
      if (!r) continue
      for (const [group, items] of r.shopping)
        for (const [id, title, amount, raw] of items) {
          const name = aliases[title.toLowerCase()] || title
          const g = group === 'Meat & frozen' ? (id === 'peas' ? 'Frozen' : 'Meat') : group
          const oldUnit = title === 'Garlic cloves' ? 'clove' : raw
          const unit = oldUnit.toLowerCase() || 'whole'
          const oldKey = g + '|' + name.toLowerCase() + '|' + oldUnit
          const key = g + '|' + name.toLowerCase() + '|' + unit
          if (!map.has(key)) map.set(key, { key, g, name, unit, amount: 0, sources: [], old: [] })
          const item = map.get(key)
          item.amount += (amount * b.size) / r.serves
          item.sources.push(label(b) + ' · ' + b.size + ' servings')
          item.old.push(oldKey)
        }
    }
    for (const i of map.values()) if (i.unit === 'whole') i.amount = Math.ceil(i.amount - 1e-8)
    return [...map.values()]
  }
  function fmt(i) {
    if (i.unit === 'taste') return 'To taste'
    if (i.manual) return ''
    const n = i.amount,
      a = Math.floor(n + 1e-8)
    const f = [
      [0.125, '⅛'],
      [0.25, '¼'],
      [1 / 3, '⅓'],
      [0.5, '½'],
      [2 / 3, '⅔'],
      [0.75, '¾'],
      [0.875, '⅞'],
    ].find(([v]) => Math.abs(n - a - v) < 1e-6)
    return (
      (f ? (a ? a + ' ' : '') + f[1] : String(Math.round(n * 100) / 100)) +
      (i.unit === 'whole'
        ? ''
        : ' ' +
          i.unit +
          (n > 1 && ['clove', 'slice', 'stalk', 'bunch', 'head', 'sprig', 'cup'].includes(i.unit) ? 's' : ''))
    )
  }
  // Import old checkmarks only for matching ingredients and batch quantities
  if (!trip.imported) {
    function importMarks(batches, checks) {
      for (const i of groceries(batches))
        if (i.old.every((k) => checks.includes(k))) trip.marks[i.key] = { amount: i.amount, status: 'bought' }
    }
    importMarks(extra(), collection.checks)
    for (const [scope, checks] of Object.entries(plan.grocery)) {
      const refs = scope.split('|')[1]?.split(',') || []
      const batches = plan.batches.filter((b) => refs.includes(b.id + ':' + b.recipe + ':' + b.size))
      if (batches.length === refs.length) importMarks(batches, checks)
    }
    trip.imported = true
    save(trip)
  }
  let items = []
  function status(i) {
    const mark = trip.marks[i.key]
    return mark && mark.amount >= i.amount ? mark.status : ''
  }
  const collapsed = new Set()
  function draw() {
    const done = items.filter(status),
      open = items.filter((i) => !status(i))
    $('progress').textContent = done.length + ' of ' + items.length
    $('bar').max = items.length || 1
    $('bar').value = done.length
    $('copy').disabled = !open.length
    $('clear').disabled = !done.length
    function row(i) {
      const index = items.indexOf(i)
      return `<div class="grocery ${status(i) ? 'checked' : ''}">
        <input type="checkbox" aria-label="${esc(i.name)}" data-mark="${index}" ${status(i) ? 'checked' : ''}>
        ${i.manual ? `<span>${esc(i.name)}</span>` : `<details><summary>${esc(i.name)}</summary>${i.sources.map((s) => `<small>${esc(s)}</small>`).join('')}</details>`}
        <strong>${fmt(i)}</strong>${i.manual ? `<button data-delete="${index}" aria-label="Remove ${esc(i.name)}">×</button>` : `<button data-have="${index}">${status(i) === 'have' ? 'In pantry' : status(i) ? 'Undo' : 'Already have'}</button>`}</div>`
    }
    const groups = [...new Set(open.map((i) => i.g))].sort()
    if (done.length) groups.push('Checked')
    $('list').innerHTML =
      groups
        .map(
          (g) =>
            `<details class="dept" ${collapsed.has(g) ? '' : 'open'}><summary>${esc(g)}</summary>${(g === 'Checked' ? done : open.filter((i) => i.g === g)).map(row).join('')}</details>`,
        )
        .join('') || '<a href="planner/">Plan a meal</a>'
    document.querySelectorAll('.dept').forEach(
      (el) =>
        (el.ontoggle = () => {
          const g = el.firstChild.textContent
          el.open ? collapsed.delete(g) : collapsed.add(g)
        }),
    )
  }
  function render() {
    dates(render)
    const selected = plan.batches.filter((b) => chosen(b) && recipe(b.recipe))
    const extras = extra()
    $('sources').innerHTML =
      `<summary>Recipes ${selected.length + extras.length}</summary>` +
      plan.batches
        .filter((b) => recipe(b.recipe))
        .sort(
          (a, b) =>
            Number(inRange(b.date, range())) - Number(inRange(a.date, range())) ||
            b.date.localeCompare(a.date),
        )
        .map(
          (b) =>
            `<label class="batch row"><input type="checkbox" data-batch="${esc(b.id)}" ${chosen(b) ? 'checked' : ''}>${esc(label(b))} · ${b.size} servings</label>`,
        )
        .join('') +
      extras
        .map(
          (b) =>
            `<div class="batch row"><a href="${recipe(b.recipe).path}">${esc(label(b))}</a><label>Servings<input type="number" min="1" max="12" value="${b.size}" data-size="${b.recipe}"></label><button data-remove="${b.recipe}">Remove</button></div>`,
        )
        .join('') +
      `<form class="row" id="addRecipe"><select aria-label="Recipe" id="extra">${window.RECIPES.filter(
        (r) => !(r.id in collection.selected),
      )
        .map((r) => `<option value="${r.id}">${esc(r.title)}</option>`)
        .join('')}</select><button>Add recipe</button></form>`
    $('addRecipe').onsubmit = (e) => {
      e.preventDefault()
      const r = recipe($('extra').value)
      if (r) {
        collection.selected[r.id] = r.serves
        save(collection)
        render()
      }
    }
    items = groceries([...selected, ...extras])
      .concat(trip.manual)
      .sort((a, b) => a.g.localeCompare(b.g) || a.name.localeCompare(b.name))
    // A new trip or an increased quantity must not inherit stale checks
    for (const key of Object.keys(trip.marks)) {
      const i = items.find((i) => i.key === key)
      if (!i || !status(i)) delete trip.marks[key]
      else trip.marks[key].amount = i.amount
    }
    save(trip)
    draw()
  }
  $('sources').onchange = (e) => {
    const t = e.target
    if (t.dataset.batch) {
      trip.override[t.dataset.batch] = t.checked
      save(trip)
    } else if (t.dataset.size) {
      collection.selected[t.dataset.size] = Math.min(12, Math.max(1, Math.round(+t.value) || 1))
      save(collection)
    } else return
    render()
  }
  $('sources').onclick = (e) => {
    if (e.target.dataset.remove) {
      delete collection.selected[e.target.dataset.remove]
      save(collection)
      render()
    }
  }
  $('manual').onsubmit = (e) => {
    e.preventDefault()
    const name = $('item').value.trim()
    if (!name) return
    trip.manual.push({ name, key: uid(), g: 'Extras', manual: true, amount: 1 })
    $('item').value = ''
    save(trip)
    render()
  }
  $('list').onclick = (e) => {
    const d = e.target.dataset,
      i = items[d.mark ?? d.have ?? d.delete]
    if (!i) return
    if (d.delete != null) {
      trip.manual = trip.manual.filter((v) => v !== i)
      save(trip)
      render()
      return
    }
    if (status(i)) delete trip.marks[i.key]
    else trip.marks[i.key] = { amount: i.amount, status: d.have != null ? 'have' : 'bought' }
    save(trip)
    draw()
  }
  $('clear').onclick = () => {
    trip.marks = {}
    save(trip)
    draw()
  }
  $('copy').onclick = async () => {
    const open = items.filter((i) => !status(i))
    const text = [...new Set(open.map((i) => i.g))]
      .map(
        (g) =>
          g +
          '\n' +
          open
            .filter((i) => i.g === g)
            .map((i) => (fmt(i) + ' ' + i.name).trim())
            .join('\n'),
      )
      .join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      toast('Copied')
    } catch {
      popup('Copy list', `<textarea rows="12" id="fallback">${esc(text)}</textarea>`)
      $('fallback').select()
    }
  }
  render()
}
