// Remember the reader's language choice (All / Thai / English)
try { const s = localStorage.getItem('show'); if (s) document.documentElement.dataset.show = s; } catch (e) {}
