#!/usr/bin/env python3
"""Karshis Designs touches after build_site.py: keep the contact form on its own
email-app handler (not Webflow's), and add basic hardening."""
import os, re, sys
SITE = sys.argv[1] if len(sys.argv) > 1 else 'site'
CSP = "object-src 'none'; base-uri 'self'; form-action 'self' https://formsubmit.co; upgrade-insecure-requests"
TAGS = ('<meta http-equiv="Content-Security-Policy" content="%s"/>' % CSP +
        '<meta name="referrer" content="strict-origin-when-cross-origin"/>')
EMAIL = 'karshisdesigns@gmail.com'
TYPES = ['Architectural design', 'Interior design', 'Product design', '3D printing',
         'Graphic design', 'Mural', 'Something else']
TIMES = ['As soon as possible', 'In 1 to 3 months', 'In 3 to 6 months', 'Just exploring']
FORM_JS = r'''<script>
/* Contact form: sent by email through FormSubmit, no Webflow needed */
(function(){
  var form=document.getElementById('kdForm'); if(!form) return;
  var wrap=form.parentNode, done=wrap.querySelector('.w-form-done'), fail=wrap.querySelector('.w-form-fail');
  var btn=form.querySelector('[type=submit]'), label=btn.value;
  form.addEventListener('submit',function(e){
    e.preventDefault(); if(fail) fail.style.display='none';
    btn.disabled=true; btn.value='Sending...';
    fetch('https://formsubmit.co/ajax/%s',{method:'POST',headers:{'Accept':'application/json'},body:new FormData(form)})
      .then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); })
      .then(function(){ form.style.display='none'; if(done) done.style.display='block'; })
      .catch(function(){ btn.disabled=false; btn.value=label; if(fail) fail.style.display='block'; });
  });
})();
</script>''' % EMAIL

def opts(first, items):
    return '<option value="">%s</option>' % first + ''.join('<option>%s</option>' % i for i in items)

def fix_contact(s):
    s = s.replace('<div class="w-form"><form id="kdForm"', '<div class="kd-form-wrap"><form id="kdForm"')
    s = re.sub(r'<form id="kdForm"[^>]*>', '<form id="kdForm" method="post">'
               '<input type="hidden" name="_subject" value="New project request from karshisdesigns.com"/>'
               '<input type="hidden" name="_template" value="table"/>'
               '<input type="text" name="_honey" style="display:none" tabindex="-1" autocomplete="off"/>', s, count=1)
    dup = '<div class="kd-field"><label for="">Timeline</label><select id="kdTimeline" name="field" data-name="Field" class="w-select"></select></div>'
    if s.count(dup) == 2:
        s = s.replace(dup + dup, dup)
    for fid, name in [('kdName', 'name'), ('kdEmail', 'email'), ('kdType', 'project type'),
                      ('kdTimeline', 'timeline'), ('kdMsg', 'details')]:
        s = re.sub(r'(<(?:input|select|textarea)[^>]*?)name="field" data-name="Field"([^>]*?id="%s")' % fid,
                   r'\1name="%s"\2' % name, s)
        s = re.sub(r'(<(?:input|select|textarea)[^>]*?id="%s"[^>]*?)name="field" data-name="Field"' % fid,
                   r'\1name="%s"' % name, s)
    s = re.sub(r'(<input[^>]*id="kd(Name|Email)")', r'\1 required=""', s)
    s = re.sub(r'(<select id="kdType"[^>]*>)</select>', lambda m: m.group(1) + opts('Choose one', TYPES) + '</select>', s)
    s = re.sub(r'(<select id="kdTimeline"[^>]*>)</select>', lambda m: m.group(1) + opts('Choose one', TIMES) + '</select>', s)
    s = s.replace('Submitting opens your email app pre-filled and addressed to me, nothing to install.',
                  'Sends straight to my inbox, nothing to install.')
    s = s.replace('class="w-form-done"', 'class="w-form-done" style="display:none"')
    s = s.replace('class="w-form-fail"', 'class="w-form-fail" style="display:none"')
    s = s.replace('</body>', FORM_JS + '</body>')
    return s

# The new home page (Now boarding) lives in home/ so a rebuild from mirror/
# does not replace it. Copy it over the Webflow home page.
import shutil
HOME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'home')
if os.path.isdir(HOME):
    shutil.copytree(HOME, SITE, dirs_exist_ok=True)

for f in os.listdir(SITE):
    if not f.endswith('.html'):
        continue
    p = os.path.join(SITE, f)
    s = open(p, encoding='utf-8', errors='surrogateescape').read()
    s = re.sub(r'<link href="https://cdn\.prod\.website-files\.com" rel="preconnect"[^>]*/>', '', s)
    if 'Content-Security-Policy' not in s:
        s = re.sub(r'(<head[^>]*>)', r'\1' + TAGS, s, count=1)
    # Turn off the free-plan "Made in Webflow" badge, which webflow.js adds
    # when the page says it is on the free plan.
    s = s.replace(' data-wf-status="1"', '')
    # webflow.js also shows the badge when this names a webflow.io address.
    s = s.replace('data-wf-domain="karshisdesigns.webflow.io"', 'data-wf-domain="karshisdesigns.com"')
    if f == 'contact.html':
        s = fix_contact(s)
    open(p, 'w', encoding='utf-8', errors='surrogateescape').write(s)
print('done')
