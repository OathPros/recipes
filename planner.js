{
  const {
    $,
    esc,
    uid,
    recipe,
    plan,
    trip,
    save,
    shift,
    today,
    pretty,
    inRange,
    range,
    setRange,
    dates,
    photo,
    popup,
    toast,
  } = K
  const meals = ['Breakfast', 'Lunch', 'Dinner']
  const batch = (id) => plan.batches.find((b) => b.id === id)
  const entries = (b) => plan.entries.filter((e) => e.batch === b.id)
  const available = (b, skip) => {
    const used = new Set(
      entries(b)
        .filter((e) => e.id !== skip)
        .flatMap((e) => e.portions),
    )
    return Array.from({ length: b.size }, (_, i) => i + 1).filter((i) => !used.has(i))
  }
  const name = (b) => recipe(b.recipe)?.title || 'Unavailable recipe'
  const input = (label, id, value, type = 'date', extra = '') =>
    `<label>${label}<input required type="${type}" id="${id}" value="${value}" ${extra}></label>`
  const mealSelect = (m, id) =>
    `<label>Meal<select id="${id}">${meals.map((n) => `<option ${m === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`
  const close = () => $('popup').close()
  function commit(d) {
    save(plan)
    if (d && !inRange(d, range())) setRange(d, shift(d, 6))
    close()
    render()
  }
  function render() {
    const [a, z] = range()
    dates(render)
    let html = ''
    for (let d = a; d <= z; d = shift(d, 1)) {
      const day = d
      html += `<section class="day"><h2 class="${day === today ? 'today' : ''}">${pretty(day, { weekday: 'short', month: 'short', day: 'numeric' })}</h2>${meals
        .map((m) => {
          const cards = plan.entries
            .filter((e) => e.date === day && e.meal === m && batch(e.batch))
            .map((e) => {
              const b = batch(e.batch),
                r = recipe(b.recipe)
              return `<button draggable="true" class="meal ${b.date === day ? '' : 'left'}" data-entry="${esc(e.id)}">${r ? photo(r) : ''}<strong>${esc(name(b))}</strong><small title="Portions ${e.portions.join(', ')}">${b.date === day ? 'Cook' : 'Leftovers'} · ${e.portions.length} ${e.portions.length === 1 ? 'portion' : 'portions'}</small></button>`
            })
            .join('')
          return `<div class="slot" data-date="${day}" data-meal="${m}"><button class="slotAdd" aria-label="Add ${m} ${day}">${m}<span>+</span></button>${cards}</div>`
        })
        .join('')}</section>`
      if (d === z) break
    }
    const board = $('board'),
      x = board.scrollLeft
    board.innerHTML = html
    board.scrollLeft = x
    const list = plan.batches
      .filter(
        (b) =>
          inRange(b.date, range()) || entries(b).some((e) => inRange(e.date, range())) || available(b).length,
      )
      .sort((b, c) => b.date.localeCompare(c.date))
    $('batches').innerHTML = list.length
      ? '<h2>Batches</h2>' +
        list
          .map(
            (b) =>
              `<div class="batch row">${recipe(b.recipe) ? `<a href="${recipe(b.recipe).path}?servings=${b.size}">${esc(name(b))}</a>` : esc(name(b))}<span>${pretty(b.date)} · ${b.size} portions</span><b>${available(b).length} free</b>${available(b).length ? `<button data-assign="${esc(b.id)}">Assign</button>` : ''}<button data-edit="${esc(b.id)}">Edit</button></div>`,
          )
          .join('')
      : ''
  }
  function editBatch(b) {
    popup(
      name(b),
      `<form id="edit">${input('Cook date', 'cook', b.date)}${input('Batch size', 'size', b.size, 'number', 'min="1" max="12"')}<div class="row"><button class="primary">Save</button><button id="remove" type="button">Delete batch</button></div></form>`,
    )
    $('remove').onclick = () => {
      if (!confirm('Delete this batch and its scheduled meals')) return
      plan.entries = plan.entries.filter((e) => e.batch !== b.id)
      plan.batches = plan.batches.filter((v) => v !== b)
      commit()
    }
    $('edit').onsubmit = (e) => {
      e.preventDefault()
      const d = $('cook').value,
        n = +$('size').value
      if (entries(b).some((e) => e.date < d)) return toast('Move earlier meals before changing the cook date')
      if (entries(b).some((e) => e.portions.some((p) => p > n)))
        return toast('Release assigned portions before reducing this batch')
      Object.assign(b, { size: n, date: d })
      commit(d)
    }
  }
  function schedule(d, m = 'Dinner', r = null, b = null, entry = null, n = null) {
    const free = plan.batches.filter((x) => available(x, entry?.id).length && recipe(x.recipe))
    const options = window.RECIPES.map(
      (v) => `<option value="${v.id}" ${v === r ? 'selected' : ''}>${esc(v.title)}</option>`,
    ).join('')
    popup(
      entry ? 'Edit meal' : 'Plan a meal',
      `<form id="schedule"><label>Recipe<select id="choice"><optgroup label="Cook a batch">${options}</optgroup>${free.length ? `<optgroup label="Available leftovers">${free.map((x) => `<option value="batch/${esc(x.id)}" ${x === b ? 'selected' : ''}>${esc(name(x))} · ${pretty(x.date)} · ${available(x, entry?.id).length} free</option>`).join('')}</optgroup>` : ''}</select></label>
      <div id="freeChoices" class="row"></div><div class="row" id="cookFields">${input('Cook date', 'cook', d)}${input('Batch size', 'size', n || r?.serves || window.RECIPES[0].serves, 'number', 'min="1" max="12"')}</div>
      <div id="alloc"></div><div class="row"><button type="button" id="repeat">Add another meal</button><output id="balance"></output></div>
      <div class="row"><button class="primary" id="submit">Save meal</button>${entry ? '<button type="button" id="remove">Remove meal</button>' : ''}</div></form>`,
    )
    const chosen = () => batch($('choice').value.split('/')[1])
    const rows = () => [...$('alloc').children]
    const pool = () =>
      chosen()
        ? available(chosen(), entry?.id)
        : Array.from({ length: Math.min(12, +$('size').value) }, (_, i) => i + 1)
    let serial = 0
    function update() {
      const current = chosen()
      const choices = free.filter((x) => x.date <= $('day0').value && x !== current)
      $('freeChoices').hidden = !choices.length
      $('freeChoices').innerHTML = choices.length
        ? '<strong>Available leftovers</strong>' +
          choices
            .map(
              (x) =>
                `<button type="button" data-left="${esc(x.id)}">${esc(name(x))} · ${pretty(x.date)} · ${available(x, entry?.id).length} free</button>`,
            )
            .join('')
        : ''
      $('cookFields').hidden = !!current
      $('cook').disabled = $('size').disabled = !!current
      const min = current?.date || $('cook').value
      let left = pool().length
      rows().forEach((row) => {
        row.querySelector('[type=date]').min = min
        left -= +row.querySelector('[type=number]').value
      })
      $('balance').textContent = left < 0 ? `${-left} over batch size` : `${left} portions free`
      $('repeat').disabled = left <= 0
      $('submit').disabled = left < 0
    }
    function add(day, meal, count) {
      const id = serial++
      $('alloc').insertAdjacentHTML(
        'beforeend',
        `<div class="row allocation">${input('Date', 'day' + id, day)}${mealSelect(meal, 'meal' + id)}${input('Portions', 'num' + id, count, 'number', 'min="1" max="12"')}${id ? '<button type="button" aria-label="Remove date">×</button>' : ''}</div>`,
      )
      const remove = $('alloc').lastChild.querySelector('button')
      if (remove)
        remove.onclick = () => {
          remove.parentElement.remove()
          update()
        }
      update()
    }
    add(d, m, entry?.portions.length || Math.min(2, pool().length))
    $('choice').onchange = () => {
      const v = recipe($('choice').value)
      if (v) $('size').value = v.serves
      else if ($('day0').value < chosen().date) $('day0').value = chosen().date
      $('num0').value = Math.min(+$('num0').value, pool().length)
      update()
    }
    $('freeChoices').onclick = (e) => {
      if (!e.target.dataset.left) return
      $('choice').value = 'batch/' + e.target.dataset.left
      $('choice').onchange()
    }
    $('schedule').oninput = update
    $('cook').onchange = () => {
      if ($('day0').value < $('cook').value) $('day0').value = $('cook').value
      update()
    }
    $('repeat').onclick = () => {
      const last = rows().at(-1),
        count = +last.querySelector('[type=number]').value
      add(
        shift(last.querySelector('input').value || d, 1),
        last.querySelector('select').value,
        Math.min(count, parseInt($('balance').value)),
      )
    }
    if (entry)
      $('remove').onclick = () => {
        plan.entries = plan.entries.filter((e) => e !== entry)
        commit()
      }
    $('schedule').onsubmit = (e) => {
      e.preventDefault()
      const target = chosen() || {
        id: uid(),
        recipe: $('choice').value,
        date: $('cook').value,
        size: +$('size').value,
      }
      const numbers = pool()
      if (entry && target === b)
        numbers.sort((i, j) => Number(entry.portions.includes(j)) - Number(entry.portions.includes(i)))
      const added = rows().map((row) => ({
        id: uid(),
        batch: target.id,
        date: row.querySelector('input').value,
        meal: row.querySelector('select').value,
        portions: numbers.splice(0, +row.querySelector('[type=number]').value),
      }))
      if (!chosen()) plan.batches.push(target)
      const [a, z] = range()
      const first = [...added.map((e) => e.date), ...(!chosen() ? [target.date] : [])].sort()[0]
      const last = added
        .map((e) => e.date)
        .sort()
        .at(-1)
      if (first > z || last < a) setRange(first, last)
      else if (first < a || last > z) setRange(first < a ? first : a, last > z ? last : z)
      plan.entries = plan.entries.filter((e) => e !== entry).concat(added)
      commit(added[0].date)
    }
  }
  $('new').onclick = () => schedule(range()[0])
  $('shop').onclick = () => {
    if (trip.shop) trip.override = {}
    delete trip.shop
    save(trip)
  }
  $('batches').onclick = (e) => {
    const b = batch(e.target.dataset.edit || e.target.dataset.assign)
    if (b)
      e.target.dataset.edit
        ? editBatch(b)
        : schedule(b.date > range()[0] ? b.date : range()[0], 'Dinner', null, b)
  }
  const board = $('board')
  board.onclick = (e) => {
    const slot = e.target.closest('.slot'),
      card = e.target.closest('[data-entry]')
    if (!slot) return
    const item = plan.entries.find((v) => v.id === card?.dataset.entry)
    schedule(slot.dataset.date, slot.dataset.meal, null, item ? batch(item.batch) : null, item)
  }
  board.ondragstart = (e) => {
    const card = e.target.closest('[data-entry]')
    if (card) e.dataTransfer.setData('text/plain', card.dataset.entry)
  }
  board.ondragover = (e) => {
    if (e.target.closest('.slot')) e.preventDefault()
  }
  board.ondrop = (e) => {
    e.preventDefault()
    const slot = e.target.closest('.slot'),
      item = plan.entries.find((v) => v.id === e.dataTransfer.getData('text/plain'))
    if (!slot || !item) return
    if (slot.dataset.date < batch(item.batch).date) return toast('Choose a meal on or after the cook date')
    Object.assign(item, { date: slot.dataset.date, meal: slot.dataset.meal })
    commit()
  }
  $('print').onclick = () => window.print()
  render()
  const params = new URLSearchParams(location.search),
    r = recipe(params.get('recipe'))
  if (r) {
    history.replaceState(null, '', location.pathname)
    schedule(range()[0], 'Dinner', r, null, null, +params.get('servings'))
  }
}
