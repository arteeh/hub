const worlds = new Set([
  'square',
  'lounge',
  '100avatars',
  'commons',
  'vrmc',
  'directory',
  'garden',
  'greenhouse',
  'converter'
]);

export default {
  fetch(request) {
    const url = new URL(request.url);
    const label = url.hostname.split('.')[0];
    if (url.hostname === 'www.arteeh.com') url.host = 'arteeh.com';
    else if (worlds.has(label)) url.host = label + '.a-worlds.org';
    else url.host = 'square.a-worlds.org';
    url.protocol = 'https:';
    url.port = '';
    return Response.redirect(url.href, 301);
  }
};
