(function () {
  'use strict';
  const locale = window.SiteLanguage;
  const text = locale.text;
const $=s=>document.querySelector(s);
const words=JSON.parse($('#site-copy').textContent);
const toggle=$('#toggle'), nav=$('nav'), language=$('details');
function menu(open){
 nav.classList.toggle('open',open);
 toggle.setAttribute('aria-expanded',String(open));
 toggle.setAttribute('aria-label',words[open?'nav.close':'nav.open']);
}
document.addEventListener('click',e=>{
 menu(toggle.contains(e.target)&&!nav.classList.contains('open'));
 if(!language.contains(e.target))language.open=false;
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
 if(language.open){language.open=false;$('summary').focus()}
 if(nav.classList.contains('open')){menu(false);toggle.focus()}
 }
});
document.addEventListener('focusin',e=>{
 if(!language.contains(e.target))language.open=false;
 if(!nav.contains(e.target)&&!toggle.contains(e.target))menu(false);
});
toggle.addEventListener('click',()=>requestAnimationFrame(()=>{if(nav.classList.contains('open'))nav.firstElementChild.focus({preventScroll:true})}));
window.matchMedia('(min-width:1021px)').addEventListener('change',()=>menu(false));
function update(){
 let current='#top';
 for(const section of document.querySelectorAll('section'))if(section.getBoundingClientRect().top<=Math.min(240,innerHeight*.38))current='#'+section.id;
 for(const a of nav.children)a.classList.toggle('active',a.hash===current)
 for(const a of document.querySelectorAll('.langs a'))a.hash=current;
}
update();window.addEventListener('scroll',update,{passive:true});
  const year = document.getElementById('copyright-year');
  if (year) year.textContent = String(new Date().getFullYear());

  const form = document.getElementById('contact-form');
  const panel = document.getElementById('contact-form-panel');
  const submit = document.getElementById('contact-submit');
  const submitLabel = document.getElementById('contact-submit-label');
  const status = document.getElementById('contact-form-status');
  const availability = document.getElementById('contact-form-availability');
  const config = window.MARKETVISION_FORM;
  const accessKey = config && typeof config.accessKey === 'string' ? config.accessKey.trim() : '';
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  const configured = uuidPattern.test(accessKey);
  if (!form || !panel || !submit || !submitLabel || !status || !availability) return;

  const fields = {
    name: form.elements.namedItem('name'),
    business: form.elements.namedItem('business'),
    email: form.elements.namedItem('email'),
    topic: form.elements.namedItem('topic'),
    message: form.elements.namedItem('message'),
    botcheck: form.elements.namedItem('botcheck')
  };
  if (Object.values(fields).some(function (field) { return !field; })) return;
  locale.bindValidation(form);
  let sending = false;

  function showFormStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state;
    status.setAttribute('role', state === 'error' ? 'alert' : 'status');
    status.setAttribute('aria-live', state === 'error' ? 'assertive' : 'polite');
    status.hidden = false;
    if (state !== 'sending') status.focus();
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (sending) return;
    if (!configured) {
      showFormStatus(text('form.unavailable'), 'error');
      return;
    }
    ['name', 'business', 'email', 'message'].forEach(function (name) {
      fields[name].value = fields[name].value.trim();
    });
    if (!form.reportValidity()) return;
    if (fields.botcheck.checked) {
      showFormStatus(text('form.refreshError'), 'error');
      return;
    }

    const payload = {
      access_key: accessKey,
      subject: 'MarketVision Technology — website enquiry',
      from_name: 'MarketVision Technology',
      name: fields.name.value,
      business: fields.business.value,
      email: fields.email.value,
      replyto: fields.email.value,
      topic: fields.topic.value,
      message: fields.message.value,
      language: locale.language,
      botcheck: false
    };
    const controlStates = Array.from(form.elements).map(function (control) {
      return { control: control, disabled: control.disabled };
    });
    sending = true;
    controlStates.forEach(function (item) { item.control.disabled = true; });
    form.setAttribute('aria-busy', 'true');
    submitLabel.textContent = text('form.sendingButton');
    showFormStatus(text('form.sending'), 'sending');

    const controller = new AbortController();
    const timeout = window.setTimeout(function () { controller.abort(); }, 20000);
    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const result = await response.json();
      if (!response.ok || !result || result.success !== true) {
        showFormStatus(text('form.rejected'), 'error');
        return;
      }
      form.reset();
      showFormStatus(text('form.success'), 'success');
    } catch (error) {
      const message = error && error.name === 'AbortError'
        ? text('form.timeout')
        : text('form.error');
      showFormStatus(message, 'error');
    } finally {
      window.clearTimeout(timeout);
      controlStates.forEach(function (item) { item.control.disabled = item.disabled; });
      form.setAttribute('aria-busy', 'false');
      submitLabel.textContent = text('form.send');
      sending = false;
    }
  });

  submit.disabled = !configured;
  availability.hidden = configured;
}());
