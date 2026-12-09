/** Formulários de contato e assistência: envia para /api/contato; se o envio falhar, oferece WhatsApp/e-mail já preenchidos. */
import { $, $$, escapeHtml } from './util.ts';
import { getAttribution } from './attribution.ts';
import { telefoneBrasileiro } from '../worker/antispam.ts';

const WA = '5511998502939';

export default (): void => {
  $$<HTMLFormElement>('form[data-form]').forEach((form) => {
    const status = $('[data-form-status]', form)!;
    const btn = $<HTMLButtonElement>('[data-form-submit]', form)!;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.className = 'form__status';
      const invalid = $$<HTMLInputElement | HTMLTextAreaElement>('[required]', form).filter((f) => !f.value.trim());
      $$('[aria-invalid]', form).forEach((f) => f.removeAttribute('aria-invalid'));
      if (invalid.length) {
        invalid.forEach((f) => f.setAttribute('aria-invalid', 'true'));
        status.classList.add('is-error');
        status.textContent = 'Preencha nome, telefone e mensagem para enviar.';
        invalid[0]!.focus();
        return;
      }
      const tel = $<HTMLInputElement>('[name=telefone]', form);
      if (tel && !telefoneBrasileiro(tel.value)) {
        tel.setAttribute('aria-invalid', 'true');
        status.classList.add('is-error');
        status.textContent = 'Confira o telefone: informe DDD + número válido.';
        tel.focus();
        return;
      }
      const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
      btn.disabled = true;
      btn.textContent = 'Enviando…';
      try {
        const r = await fetch('/api/contato', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...data, pagina: location.pathname, ...getAttribution() }) });
        if (!r.ok) throw new Error(String(r.status));
        form.reset();
        status.classList.add('is-ok');
        status.innerHTML = '<strong>Mensagem enviada.</strong> A equipe JWL responde em horário comercial pelo telefone ou e-mail informado.';
      } catch {
        const text = `Olá! Sou ${data.nome ?? ''}. ${data.produto ? `Produto: ${data.produto}. ` : ''}${data.mensagem ?? ''} (Tel: ${data.telefone ?? ''})`;
        const to = data.tipo === 'assistencia' ? 'assistencia@jwlbrasil.com.br' : 'vendas@jwlbrasil.com.br';
        status.classList.add('is-error');
        status.innerHTML = `Não foi possível enviar pelo site agora. Mande a mesma mensagem por <a href="https://wa.me/${WA}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">WhatsApp</a> ou <a href="mailto:${to}?subject=${encodeURIComponent('Contato pelo site')}&body=${encodeURIComponent(text)}">e-mail</a> — o texto já vai preenchido.`;
        void escapeHtml;
      } finally {
        btn.disabled = false;
        btn.textContent = 'Enviar mensagem';
      }
    });
  });
};
