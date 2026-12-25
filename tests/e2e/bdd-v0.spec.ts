import { expect, test } from '@playwright/test';

test.describe('BDD — mittyfofuras V0 (Vitrine, Base Privada SQL e Checkout WhatsApp)', () => {
  test('Jornada 1: Vitrine pública, detalhes do produto sem vazar link do Drive, SEO e páginas legais', async ({
    page,
    request,
  }) => {
    await test.step('Dado que o visitante acessa a página inicial da mittyfofuras', async () => {
      await page.goto('/');
      await expect(page).toHaveTitle(/mittyfofuras/i);
      await expect(page.getByTestId('product-card-kit-pascoa-fofo')).toBeVisible();
      await expect(page.getByTestId('product-card-planner-2026-floral')).toBeVisible();
    });

    await test.step('Quando filtra pela categoria "Kits Festa"', async () => {
      await page.getByRole('button', { name: 'Kits Festa' }).click();
      await expect(page.getByTestId('product-card-kit-festa-bosque-encantado')).toBeVisible();
      await expect(page.getByTestId('product-card-kit-pascoa-fofo')).toBeHidden();
    });

    await test.step('E acessa a página do produto "/produto/kit-pascoa-fofo"', async () => {
      await page.goto('/produto/kit-pascoa-fofo');
      await expect(page.getByRole('heading', { name: 'Kit Páscoa Fofo' })).toBeVisible();
      const html = await page.content();
      expect(html).not.toContain('drive.google.com');
    });

    await test.step('Então as páginas legais, robots.txt, sitemap.xml e /api/health respondem corretamente', async () => {
      for (const path of ['/termos-de-uso', '/politica-de-privacidade']) {
        const res = await request.get(path);
        expect(res.status()).toBe(200);
      }
      const health = await request.get('/api/health');
      expect(health.status()).toBe(200);
      const healthJson = await health.json();
      expect(healthJson.status).toBe('ok');
      expect(healthJson.service).toBe('mittyfofuras');

      const robotsRes = await request.get('/robots.txt');
      expect(robotsRes.status()).toBe(200);
      expect(await robotsRes.text()).toContain('Disallow: /studio');

      const sitemapRes = await request.get('/sitemap.xml');
      expect(sitemapRes.status()).toBe(200);
      expect(await sitemapRes.text()).toContain('/produto/kit-pascoa-fofo');
    });
  });

  test('Jornada 2: API /api/whatsapp-orders ignora preço adulterado, grava pedido com código e inclui link de todos os produtos', async ({
    request,
  }) => {
    let createdCode = '';

    await test.step('Quando o cliente envia POST /api/whatsapp-orders com 2 produtos (tentando adulterar preço)', async () => {
      const res = await request.post('/api/whatsapp-orders', {
        data: {
          items: [
            { productSlug: 'kit-pascoa-fofo', quantity: 1, priceCents: 1 },
            { productSlug: 'planner-2026-floral', quantity: 2, priceCents: 1 },
          ],
        },
      });
      expect(res.status()).toBe(201);
      const body = await res.json();
      createdCode = body.orderCode;

      await test.step('Então o servidor calcula o preço oficial (2990 + 2*1990 = 6970), gera código MIT-XXXX e inclui o link de cada produto', async () => {
        expect(createdCode).toMatch(/^MIT-\d{4}$/);
        expect(body.amountCents).toBe(6970);
        expect(body.whatsappUrl).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
        expect(body.message).toContain(`#${createdCode}`);
        expect(body.message).toContain('/produto/kit-pascoa-fofo');
        expect(body.message).toContain('/produto/planner-2026-floral');
        expect(body.message).toContain('69,70');
      });
    });

    await test.step('E o pedido salvo pode ser consultado em GET /api/whatsapp-orders/:code', async () => {
      const getRes = await request.get(`/api/whatsapp-orders/${createdCode}`);
      expect(getRes.status()).toBe(200);
      const saved = await getRes.json();
      expect(saved.orderCode).toBe(createdCode);
      expect(saved.items).toHaveLength(2);
    });
  });

  test('Jornada 3: Carrinho persiste após reload, gera mensagem WhatsApp com links de todos os itens e bloqueia carrinho vazio', async ({
    page,
  }) => {
    await test.step('Dado que o cliente adiciona 2 produtos pela vitrine', async () => {
      await page.goto('/');
      await page.getByTestId('add-to-cart-kit-pascoa-fofo').click();
      await page.getByTestId('add-to-cart-planner-2026-floral').click();
      await expect(page.getByTestId('cart-badge')).toHaveText('2');
    });

    await test.step('Quando recarrega a página, o carrinho mantém os itens salvos no localStorage', async () => {
      await page.reload();
      await expect(page.getByTestId('cart-badge')).toHaveText('2');
      await page.getByTestId('open-cart-button').click();
      await expect(page.getByTestId('cart-drawer')).toBeVisible();
    });

    await test.step('E aumenta a quantidade do Planner para 2 e finaliza pelo WhatsApp', async () => {
      await page.getByTestId('inc-qty-planner-2026-floral').click();
      await expect(page.getByTestId('qty-planner-2026-floral')).toHaveText('2');
      await page.getByTestId('cart-checkout-whatsapp').click();

      const confirmLink = page.getByTestId('cart-whatsapp-confirm-link');
      await expect(confirmLink).toBeVisible();
      const href = await confirmLink.getAttribute('href');
      expect(href).toBeTruthy();
      const decoded = decodeURIComponent(href!.split('?text=')[1] || '');
      expect(decoded).toContain('/produto/kit-pascoa-fofo');
      expect(decoded).toContain('/produto/planner-2026-floral');
      expect(decoded).toContain('69,70');
    });

    await test.step('Quando remove todos os itens, o botão de finalizar fica desabilitado', async () => {
      await page.getByTestId('remove-item-kit-pascoa-fofo').click();
      await page.getByTestId('remove-item-planner-2026-floral').click();
      await expect(page.getByTestId('cart-checkout-whatsapp')).toBeDisabled();
    });
  });

  test('Jornada 4: Layout mobile (375px) sem overflow horizontal e pedido direto na página do produto', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/produto/kit-pascoa-fofo');

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasOverflow).toBe(false);

    await page.getByTestId('direct-whatsapp-order-button').click();
    const confirmLink = page.getByTestId('whatsapp-confirm-link');
    await expect(confirmLink).toBeVisible();
    const href = await confirmLink.getAttribute('href');
    expect(href).toContain('https://wa.me/');
  });
});
