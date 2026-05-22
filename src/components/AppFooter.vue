<script setup>
const serviceLinks = [
  '配送政策',
  '退换货政策',
  '质保政策',
  '电池回收',
  '常见问题',
  '技术支持',
  '批发/B2B',
  '产品验证',
]

const infoLinks = ['关于我们', '隐私政策', '服务条款', '意见反馈']
const paymentMethods = ['VISA', 'Mastercard', 'PayPal', 'AmEx', 'Stripe', 'Apple Pay', 'Discover']
</script>

<template>
  <footer class="footer">
    <div class="footer__inner">
      <!-- Column 1: Membership -->
      <div class="footer__col">
        <h3 class="footer__title">加入 Cameronsino 会员</h3>
        <p class="footer__desc">
          加入 CameronSino 会员，解锁专属折扣与优先服务。为你的每一次选择提供更可靠的支持，让品质与性价比，刚好契合你的需求。
        </p>
        <button class="footer__join-btn" type="button">立即加入或登录</button>

        <p class="footer__follow-title">关注我们</p>
        <div class="footer__social">
          <a href="#" class="footer__social-link" aria-label="Email">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
            </svg>
          </a>
          <a href="#" class="footer__social-link" aria-label="Facebook">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/>
            </svg>
          </a>
          <a href="#" class="footer__social-link" aria-label="Twitter">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z"/>
            </svg>
          </a>
          <a href="#" class="footer__social-link" aria-label="YouTube">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33A2.78 2.78 0 003.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 001.94-2 29 29 0 00.46-5.25 29 29 0 00-.46-5.43z"/>
              <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" fill="#1a1a1a"/>
            </svg>
          </a>
        </div>
      </div>

      <!-- Column 2: Service -->
      <div class="footer__col">
        <h3 class="footer__title">服务与支持</h3>
        <ul class="footer__links">
          <li v-for="link in serviceLinks" :key="link">
            <a href="#">{{ link }}</a>
          </li>
        </ul>
      </div>

      <!-- Column 3: Information -->
      <div class="footer__col">
        <h3 class="footer__title">信息</h3>
        <ul class="footer__links">
          <li v-for="link in infoLinks" :key="link">
            <a href="#">{{ link }}</a>
          </li>
        </ul>
      </div>

      <!-- Column 4: Contact -->
      <div class="footer__col">
        <h3 class="footer__title">联系我们</h3>
        <ul class="footer__contact">
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/>
              <circle cx="12" cy="10" r="3"/>
            </svg>
            <span>Cameron Sino Limited<br/>25613 Dollar Street, Ste. 7, Hayward, CA 94544, USA</span>
          </li>
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/>
            </svg>
            <span>Tel +1 510 940 8222</span>
          </li>
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
            <span>us@cameronsino.com</span>
          </li>
          <li>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.435 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>
            <span>+852 57435597</span>
          </li>
        </ul>
      </div>
    </div>

    <div class="footer__bottom">
      <div class="footer__payments">
        <span v-for="method in paymentMethods" :key="method" class="footer__payment">{{ method }}</span>
      </div>
      <p class="footer__copyright">© 2026 Cameron Sino Limited. 版权所有.</p>
    </div>
  </footer>
</template>

<style scoped>
.footer {
  background: var(--color-footer-bg);
  color: var(--color-footer-text);
  padding: 48px 0 56px;
}

.footer__inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 24px;
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr 1.2fr;
  gap: 40px;
}

.footer__title {
  color: var(--color-white);
  font-size: 16px;
  font-weight: 600;
  margin: 0 0 16px;
}

.footer__desc {
  font-size: 13px;
  line-height: 1.7;
  margin: 0 0 20px;
  color: var(--color-footer-text);
}

.footer__join-btn {
  display: inline-block;
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  padding: 12px 28px;
  border-radius: var(--radius-lg);
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
  margin-bottom: 24px;
}

.footer__join-btn:hover {
  background: var(--color-primary-dark);
}

.footer__follow-title {
  font-size: 14px;
  color: var(--color-white);
  margin: 0 0 12px;
}

.footer__social {
  display: flex;
  gap: 10px;
}

.footer__social-link {
  width: 36px;
  height: 36px;
  background: #333;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-footer-text);
  transition: background 0.2s, color 0.2s;
}

.footer__social-link:hover {
  background: var(--color-primary);
  color: var(--color-white);
}

.footer__links {
  list-style: none;
  margin: 0;
  padding: 0;
}

.footer__links li {
  margin-bottom: 10px;
}

.footer__links a {
  color: var(--color-footer-text);
  text-decoration: none;
  font-size: 13px;
  transition: color 0.2s;
}

.footer__links a:hover {
  color: var(--color-white);
}

.footer__contact {
  list-style: none;
  margin: 0;
  padding: 0;
}

.footer__contact li {
  display: flex;
  gap: 10px;
  margin-bottom: 14px;
  font-size: 13px;
  line-height: 1.6;
}

.footer__contact svg {
  flex-shrink: 0;
  margin-top: 3px;
  color: var(--color-footer-text);
}

@media (max-width: 992px) {
  .footer__inner {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 576px) {
  .footer__inner {
    grid-template-columns: 1fr;
  }
}

.footer__bottom {
  max-width: var(--max-width);
  margin: 32px auto 0;
  padding: 24px 24px 0;
  border-top: 1px solid #333;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
}

.footer__payments {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: center;
}

.footer__payment {
  background: #333;
  color: var(--color-footer-text);
  padding: 4px 12px;
  border-radius: var(--radius-sm);
  font-size: 12px;
}

.footer__copyright {
  font-size: 12px;
  color: var(--color-footer-text);
  margin: 0;
}
</style>
