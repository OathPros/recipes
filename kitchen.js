const K = (() => {
  const $ = (id) => document.getElementById(id)
  const esc = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  const uid = () => crypto.randomUUID?.() || Date.now() + '-' + Math.random()
  const recipe = (id) => window.RECIPES.find((r) => r.id === id)
  const page = document.body.dataset.page
  if (location.pathname.endsWith('/index.html'))
    history.replaceState(null, '', location.pathname.slice(0, -10) + location.search + location.hash)
  const root = page === 'recipe' ? '../../' : ''
  const paths = {
    Recipes: 'M4 4h6q2 0 2 2v15q0-2-3-2H3V4z M12 6q0-2 3-2h6v15h-6q-3 0-3 2',
    Planner: 'M3 6h18v15H3z M7 3v5m10-5v5M3 11h18M12 13v6m-3-3h6',
    Shopping: 'M3 8h18l-2 13H5z M8 10V7a4 4 0 0 1 8 0v3',
    Spices: 'M7 3h10v4H7z M8 7l-2 5v9h12v-9l-2-5 M6 13h12M10 10h.1m3.9 0h.1',
    Save: 'M6 3h12v18l-6-4-6 4z',
    Search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
    Filters: 'M3 7h5m4 0h9M3 17h9m4 0h5M8 4h4v6H8zM12 14h4v6h-4z',
  }
  const icon = (name) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`
  document.body.insertAdjacentHTML(
    'afterbegin',
    `<div class="mast"><div class="frame"><a href="${root}./" class="logo"><img src="${root}favicon.svg?v=goblin" alt="">Kitchen</a><nav>${Object.keys(
      paths,
    )
      .slice(0, 4)
      .map(
        (n) =>
          `<a href="${root}${n === 'Spices' ? 'recipes/spice-mixes/' : n === 'Recipes' ? './' : n.toLowerCase() + '/'}" ${page === n ? 'aria-current="page"' : ''}>${icon(n)}${n}</a>`,
      )
      .join('')}</nav></div></div><dialog id="popup"></dialog><div id="notice" role="status"></div>`,
  )
  let timeout
  function toast(message) {
    ;($('popup').open ? $('popup') : document.body).append($('notice'))
    $('notice').textContent = message
    clearTimeout(timeout)
    timeout = setTimeout(() => ($('notice').textContent = ''), 3200)
  }
  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key)) || {}
    } catch {
      return {}
    }
  }
  const keys = ['kitchen-collection-v1', 'kitchen-week-v1', 'kitchen-trip-v2']
  const collection = { favorites: [], selected: {}, checks: [], ...read(keys[0]) }
  const plan = { batches: [], entries: [], grocery: {}, ...read(keys[1]) }
  const trip = { manual: [], marks: {}, override: {}, ...read(keys[2]) }
  const objects = [collection, plan, trip]
  function save(...items) {
    try {
      for (const obj of items) localStorage.setItem(keys[objects.indexOf(obj)], JSON.stringify(obj))
    } catch {
      toast('Unable to save changes on this device')
    }
  }
  window.addEventListener('storage', (e) => {
    if (keys.includes(e.key)) location.reload()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload()
  })
  const iso = (d) =>
    [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join(
      '-',
    )
  const date = (s) => new Date(s + 'T12:00:00')
  const shift = (s, n) => {
    const d = date(s)
    d.setDate(d.getDate() + n)
    return iso(d)
  }
  const today = iso(new Date())
  const pretty = (s, opts = { month: 'short', day: 'numeric' }) => date(s).toLocaleDateString('en-US', opts)
  const inRange = (d, r) => d >= r[0] && d <= r[1]
  if (trip.range?.[1] < today) {
    delete trip.range
    trip.override = {}
  }
  if (trip.shop?.[1] < today) {
    delete trip.shop
    trip.override = {}
  }
  function range() {
    return (page === 'Shopping' && trip.shop) || trip.range || [today, shift(today, 6)]
  }
  function setRange(a, b) {
    if (range()[0] !== a || range()[1] !== b) trip.override = {}
    if (page === 'Shopping') trip.shop = [a, b]
    else {
      trip.range = [a, b]
      delete trip.shop
    }
    save(trip)
  }
  function dates(refresh) {
    const [a, b] = range()
    $('dates').innerHTML =
      `<form class="row"><label>From<input type="date" required id="start" value="${a}"></label><label>Through<input type="date" required id="end" value="${b}"></label><button class="primary">Apply</button><select id="preset" aria-label="Quick dates"><option value="">Quick dates</option>${page === 'Shopping' ? '<option value="plan">Planner dates</option>' : ''}<option value="prev">Previous range</option><option value="next">Next range</option><option value="1">Today</option><option value="tomorrow">Tomorrow</option>${[3, 5, 7, 14].map((n) => `<option value="${n}">Next ${n} days</option>`).join('')}</select></form>`
    const apply = (a, b) => {
      setRange(a, b)
      refresh()
    }
    $('start').onchange = () => {
      $('end').setCustomValidity('')
      if ($('end').value < $('start').value) $('end').value = $('start').value
    }
    $('end').oninput = () => $('end').setCustomValidity('')
    $('dates').firstChild.onsubmit = (e) => {
      e.preventDefault()
      if ($('end').value < $('start').value) {
        $('end').setCustomValidity('Choose an end date on or after the start')
        $('end').reportValidity()
        return
      }
      apply($('start').value, $('end').value)
    }
    $('preset').onchange = (e) => {
      const v = e.target.value
      if (v === 'plan') {
        trip.override = {}
        delete trip.shop
        save(trip)
        refresh()
      } else if (v === 'prev' || v === 'next') {
        const n = (Math.round((date(b) - date(a)) / 86400000) + 1) * (v === 'prev' ? -1 : 1)
        apply(shift(a, n), shift(b, n))
      } else if (v === 'tomorrow') apply(shift(today, 1), shift(today, 1))
      else if (v) apply(today, shift(today, +v - 1))
    }
  }
  function photo(r) {
    return `<img class="food" loading="lazy" alt="" src="${esc(r.thumbnail || root + r.image)}" data-fallback="${esc(root + r.image)}">`
  }
  document.addEventListener(
    'error',
    (e) => {
      if (e.target.dataset?.fallback) {
        const img = e.target
        const path = img.dataset.fallback
        delete img.dataset.fallback
        img.src = path
      }
    },
    true,
  )
  const saved = (id) => collection.favorites.includes(id)
  function favorite(id) {
    collection.favorites = saved(id)
      ? collection.favorites.filter((v) => v !== id)
      : [...collection.favorites, id]
    save(collection)
  }
  function popup(title, html) {
    document.body.append($('notice'))
    $('popup').innerHTML =
      `<div class="row spread"><h2>${esc(title)}</h2><button id="close">Close</button></div>${html}`
    $('close').onclick = () => $('popup').close()
    $('popup').showModal()
  }
  return {
    $,
    esc,
    uid,
    recipe,
    icon,
    toast,
    collection,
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
    saved,
    favorite,
    popup,
  }
})()
