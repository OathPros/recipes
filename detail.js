;(() => {
  const { $, photo, recipe, collection, save, favorite, saved, icon, toast } = K
  const id = document.body.dataset.id,
    r = recipe(id)
  $('plate').innerHTML = photo(r)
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
