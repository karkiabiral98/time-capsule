(function (root) {
  function formatPostmarkDate() {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kathmandu',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date());
  }

  if (typeof module === 'object' && module.exports) {
    module.exports = { formatPostmarkDate: formatPostmarkDate };
  } else {
    root.TCPostmarkDate = { formatPostmarkDate: formatPostmarkDate };
  }
})(typeof self !== 'undefined' ? self : this);