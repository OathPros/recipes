{
  const { $, esc, icon, saved, favorite, photo } = K
  const recipes = window.RECIPES
  const total = (r) => r.prep + r.cook + r.marinate
  const duration = (n) =>
    n < 60 ? n + ' min' : Math.floor(n / 60) + ' hr' + (n % 60 ? ' ' + (n % 60) + ' min' : '')
  const fields = {
    time: ['Total time', 30, 45, 60, 90, 120, 180, 360],
    difficulty: ['Max difficulty', 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    serves: ['Minimum servings', 2, 4, 6, 8],
    season: ['Season', 'Winter', 'Spring', 'Summer', 'Fall'],
    marinate: ['Marinating', 'Required', 'None'],
  }
  for (const k of ['protein', 'cuisine', 'method'])
    fields[k] = [k[0].toUpperCase() + k.slice(1), ...new Set(recipes.map((r) => r[k]))]
  const quick = {
    '30 min or less': (r) => total(r) <= 30,
    '45 min or less': (r) => total(r) <= 45,
    'No marinating': (r) => !r.marinate,
    Easy: (r) => r.difficulty <= 4,
    'One pan': (r) =>
      /sheet pan|one.pan|one.pot|one.skillet/i.test([r.method, r.description, ...r.tags].join(' ')),
    Drinks: (r) => r.tags.includes('Drinks'),
    Appetizers: (r) => r.tags.includes('Appetizers'),
    'Crock-Pot meals': (r) => /crock[ -]?pot|slow cooker/i.test([r.method, ...r.tags].join(' ')),
    Saved: (r) => saved(r.id),
  }
  const active = new Set(location.hash === '#drinks' ? ['Drinks'] : location.hash === '#crockpot' ? ['Crock-Pot meals'] : [])
  $('main').innerHTML =
    `<h1 class="sr">Recipes</h1><div class="search">${icon('Search')}<input id="query" type="search" placeholder="Search recipes" aria-label="Search recipes and ingredients"><button id="filter" aria-expanded="false">${icon('Filters')}Filters</button></div>
    <div class="fields" id="fields" hidden>${Object.entries(fields)
      .map(
        ([k, [label, ...opts]]) =>
          `<label>${label}<select id="${k}"><option value="">Any</option>${opts.map((v) => `<option value="${esc(v)}">${esc(v)}${k === 'time' ? ' min' : ''}</option>`).join('')}</select></label>`,
      )
      .join('')}</div>
    <div class="row quick">${Object.keys(quick)
      .map((k) => `<button data-quick="${k}">${k === 'Saved' ? icon('Save') : ''}${k}</button>`)
      .join(
        '',
      )}<button hidden id="reset">Reset</button><select id="sort" aria-label="Sort recipes"><option>Recently added</option><option>Shortest time</option><option>Easiest first</option><option>Alphabetical</option></select></div><div id="cards"></div>`
  function render() {
    const terms = $('query').value.trim().toLowerCase().split(/\s+/)
    const matches = recipes
      .filter((r) => {
        const hay = [
          r.title,
          r.description,
          r.method,
          r.cuisine,
          r.protein,
          ...r.seasons,
          ...r.tags,
          ...r.shopping.flatMap((g) => g[1].map((i) => i[1])),
        ]
          .join(' ')
          .toLowerCase()
        return (
          terms.every((t) => hay.includes(t)) &&
          [...active].every((k) => quick[k](r)) &&
          Object.keys(fields).every((k) => {
            const v = $(k).value
            return (
              !v ||
              (k === 'time'
                ? total(r) <= +v
                : k === 'difficulty'
                  ? r.difficulty <= +v
                  : k === 'serves'
                    ? r.serves >= +v
                    : k === 'season'
                      ? r.seasons.includes(v)
                      : k === 'marinate'
                        ? !!r.marinate === (v === 'Required')
                        : r[k] === v)
            )
          })
        )
      })
      .reverse()
      .sort(
        [
          (a, b) => b.added.localeCompare(a.added),
          (a, b) => total(a) - total(b),
          (a, b) => a.difficulty - b.difficulty,
          (a, b) => a.title.localeCompare(b.title),
        ][$('sort').selectedIndex],
      )
    document
      .querySelectorAll('[data-quick]')
      .forEach((b) => b.setAttribute('aria-pressed', active.has(b.dataset.quick)))
    const count = Object.keys(fields).filter((k) => $(k).value).length
    $('filter').innerHTML = icon('Filters') + 'Filters' + (count ? ' ' + count : '')
    $('reset').hidden = !(active.size || terms[0] || count)
    $('cards').innerHTML =
      matches
        .map(
          (
            r,
          ) => `<article><a href="${r.path}">${photo(r)}<h2>${esc(r.title)}</h2></a><div class="stats"><span>${duration(total(r))}</span><span>Serves ${r.serves}</span><span>${r.difficulty <= 4 ? 'Easy' : r.difficulty <= 7 ? 'Medium' : 'Hard'}</span></div>
      <div class="tools"><button data-save="${r.id}" aria-pressed="${saved(r.id)}" aria-label="Save ${esc(r.title)}">${icon('Save')}</button><a href="planner/?recipe=${r.id}" aria-label="Plan ${esc(r.title)}">${icon('Planner')}</a></div></article>`,
        )
        .join('') || '<p>No matching recipes</p>'
  }
  $('main').oninput = render
  $('main').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.id === 'filter') {
      $('fields').hidden = !$('fields').hidden
      b.setAttribute('aria-expanded', !$('fields').hidden)
      return
    }
    const k = b.dataset.quick
    if (k) {
      if (active.has(k)) active.delete(k)
      else {
        if (k.includes('min or less')) {
          active.delete('30 min or less')
          active.delete('45 min or less')
        }
        active.add(k)
      }
    }
    if (b.id === 'reset') {
      active.clear()
      $('query').value = ''
      Object.keys(fields).forEach((k) => ($(k).value = ''))
    }
    if (b.dataset.save) favorite(b.dataset.save)
    render()
    if (b.dataset.save)
      document.querySelector('[data-save="' + b.dataset.save + '"]')?.focus({ preventScroll: true })
  }
  render()
}
