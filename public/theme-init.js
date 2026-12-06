;(function () {
  var key = 'susu-portfolio-theme'
  var stored = null
  try {
    stored = localStorage.getItem(key)
  } catch {
    // Private browsing or blocked storage
  }
  var theme =
    stored === 'light' || stored === 'dark'
      ? stored
      : window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light'
  document.documentElement.classList.toggle('dark', theme === 'dark')
  document.documentElement.style.colorScheme = theme
  document.documentElement.dataset.theme = theme
})()
