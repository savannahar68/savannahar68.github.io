// Renders the GitHub activity section from /assets/contrib.json, which a
// scheduled workflow refreshes. If the file is missing the section stays hidden.
(function () {
  var box = document.getElementById('gh');
  if (!box) return;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function d(s) { var p = s.split('-'); return new Date(Date.UTC(+p[0], p[1] - 1, +p[2])); }
  function short(s) { var x = d(s); return MONTHS[x.getUTCMonth()] + ' ' + x.getUTCDate(); }
  function long(s) { return short(s) + ', ' + d(s).getUTCFullYear(); }
  function range(a, b) {
    if (!a) return '';
    return d(a).getUTCFullYear() === d(b).getUTCFullYear() ? short(a) + ' to ' + long(b) : long(a) + ' to ' + long(b);
  }
  function level(c) { return c === 0 ? 0 : c < 5 ? 1 : c < 15 ? 2 : c < 30 ? 3 : 4; }
  function stat(n, label, sub) {
    return '<div class="gh-stat"><span class="gh-n">' + n.toLocaleString('en-US') + '</span>' +
      '<span class="gh-l">' + label + '</span><span class="gh-s">' + sub + '</span></div>';
  }

  fetch('/assets/contrib.json').then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.json();
  }).then(function (data) {
    var days = data.days, S = 11, G = 3, TOP = 16;
    var lead = d(days[0][0]).getUTCDay();
    var cols = Math.ceil((lead + days.length) / 7);
    var W = cols * (S + G) - G, H = TOP + 7 * (S + G) - G;
    var cells = '', labels = '', lastMonth = -1, year = 0;
    days.forEach(function (day, i) {
      var k = lead + i, col = Math.floor(k / 7), row = k % 7, date = d(day[0]);
      year += day[1];
      if (date.getUTCDate() <= 7 && row === 0 && date.getUTCMonth() !== lastMonth && col < cols - 2) {
        lastMonth = date.getUTCMonth();
        labels += '<text x="' + col * (S + G) + '" y="10">' + MONTHS[lastMonth] + '</text>';
      }
      cells += '<rect class="l' + level(day[1]) + '" x="' + col * (S + G) + '" y="' + (TOP + row * (S + G)) +
        '" width="' + S + '" height="' + S + '" rx="2"><title>' + day[1] + (day[1] === 1 ? ' contribution' : ' contributions') +
        ' on ' + long(day[0]) + '</title></rect>';
    });
    box.querySelector('.gh-stats').innerHTML =
      stat(data.total, 'contributions', 'since ' + long(data.first)) +
      stat(data.current.n, 'day streak now', range(data.current.start, data.current.end)) +
      stat(data.longest.n, 'day longest streak', range(data.longest.start, data.longest.end));
    box.querySelector('.gh-map').innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + year.toLocaleString('en-US') +
      ' GitHub contributions in the last year">' + labels + cells + '</svg>';
    box.querySelector('.gh-note').textContent = year.toLocaleString('en-US') + ' contributions in the last year';
    box.hidden = false;
  }).catch(function () {});
})();
