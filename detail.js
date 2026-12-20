;(() => {
  const { $, photo, recipe, collection, save, favorite, saved, icon, toast } = K
  const id = document.body.dataset.id,
    r = recipe(id)
  const plate = $('plate')
  plate.innerHTML = photo(r)
  if (r.video) {
    const link = document.createElement('a')
    link.className = 'recipe-video'
    link.href = r.video
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    link.setAttribute('aria-label', 'Watch Short for ' + r.title + ' on YouTube (opens in a new tab)')
    const label = document.createElement('span')
    label.textContent = 'Watch Short'
    link.append(plate.querySelector('img'), label)
    plate.append(link)
  }
  function sync() {
    const n = Number($('servings').textContent)
    $('planLink').href = '../../planner/?recipe=' + id + '&servings=' + n
    $('toShop').textContent =
      collection.selected[id] === n
        ? 'View shopping'
        : collection.selected[id]
          ? 'Update shopping'
          : 'Add to shopping'
    $('bookmark').setAttribute('aria-pressed', saved(id))
    $('bookmark').innerHTML = icon('Save') + (saved(id) ? 'Saved' : 'Save')
  }
  $('bookmark').onclick = () => {
    favorite(id)
    sync()
  }
  $('toShop').onclick = () => {
    const n = Number($('servings').textContent)
    if (collection.selected[id] === n) {
      location.href = '../../shopping/'
      return
    }
    collection.selected[id] = n
    save(collection)
    sync()
    toast('Shopping updated')
  }
  new MutationObserver(sync).observe($('servings'), { childList: true })
  sync()
  let lock
  async function wake() {
    if (!document.hidden && document.body.classList.contains('cooking') && navigator.wakeLock) {
      try {
        lock = await navigator.wakeLock.request('screen')
      } catch {}
    }
  }
  document.addEventListener('visibilitychange', wake)
  $('mode').onclick = () => {
    const on = document.body.classList.toggle('cooking')
    $('mode').textContent = on ? 'Exit cooking' : 'Cook mode'
    if (on) {
      $('recipe-tab').click()
      wake()
      window.scrollTo(0, 0)
    } else lock?.release()
  }
})()
