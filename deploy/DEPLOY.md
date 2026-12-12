# Serverga joylash (deploy) yo'riqnomasi

Maqsadli muhit: **Ubuntu 24.04 (ARM64)**, umumiy (shared) server.
Ilova **systemd** xizmati sifatida ishlaydi va faqat `127.0.0.1:PORT` da tinglaydi;
tashqaridan kirish faqat **nginx** orqali. Docker va PM2 ishlatilmaydi.
Barcha bog'liqliklar sof JavaScript (masalan, `bcrypt` emas, `bcryptjs`) — ARM64 da
kompilyatsiya talab qilinmaydi.

> Quyidagi buyruqlardagi `APP_DIR`, `APP_USER`, `APP_PORT`, `DB_NAME`, `DB_USER`,
> `DOMAIN_NAME` — joy egallovchilar (placeholder). Ularni o'z qiymatlaringizga almashtiring.
> Parol va maxfiy kalitlarni hech qachon gitga yoki hujjatga yozmang.

## 1. Talablar

```bash
node -v     # v22.x yoki undan yuqori
psql --version   # PostgreSQL 16
nginx -v
```

## 2. Ilova uchun foydalanuvchi va kod

```bash
sudo useradd --system --home APP_DIR --shell /usr/sbin/nologin APP_USER
sudo git clone <repo-url> APP_DIR
cd APP_DIR
sudo npm ci --omit=dev
sudo chown -R root:APP_USER APP_DIR && sudo chmod -R o-rwx APP_DIR
```

## 3. Ma'lumotlar bazasi

```bash
sudo -u postgres createuser --pwprompt DB_USER      # parol interaktiv so'raladi
sudo -u postgres createdb --owner DB_USER DB_NAME
```

## 4. Sozlamalar fayli (env)

`.env.example` dan nusxa oling va **faqat serverda** to'ldiring:

```bash
sudo cp .env.example APP_DIR/.env
sudo chown root:APP_USER APP_DIR/.env && sudo chmod 640 APP_DIR/.env
sudo nano APP_DIR/.env
```

Muhim qiymatlar:

| O'zgaruvchi | Qiymat |
|---|---|
| `NODE_ENV` | `production` |
| `HOST` | `127.0.0.1` (boshqa qiymatda ilova ishga tushmaydi) |
| `PORT` | serverdagi bo'sh port (`APP_PORT`) |
| `DATABASE_URL` | `postgresql://DB_USER:...@127.0.0.1:5432/DB_NAME` |
| `JWT_SECRET` | `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` natijasi |

## 5. Jadvallar, demo ma'lumotlar va admin

```bash
cd APP_DIR
sudo -u APP_USER npm run db:init        # qayta ishga tushirish xavfsiz
sudo -u APP_USER npm run admin:create   # email va parol terminalda so'raladi (parol ko'rinmaydi)
```

## 6. systemd xizmati

```bash
sudo cp deploy/qizlar-dokon.service /etc/systemd/system/qizlar-dokon.service
sudo nano /etc/systemd/system/qizlar-dokon.service   # APP_DIR, APP_USER, ENV_FILE ni almashtiring
sudo systemctl daemon-reload
sudo systemctl enable --now qizlar-dokon
sudo systemctl status qizlar-dokon
curl -s http://127.0.0.1:APP_PORT/api/health        # {"status":"ok","db":"ok",...}
```

Loglar: `journalctl -u qizlar-dokon -f`

## 7. nginx

```bash
sudo cp deploy/nginx-qizlar-dokon.conf /etc/nginx/sites-available/qizlar-dokon.conf
sudo nano /etc/nginx/sites-available/qizlar-dokon.conf   # DOMAIN_NAME va APP_PORT
sudo ln -s /etc/nginx/sites-available/qizlar-dokon.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d DOMAIN_NAME     # HTTPS (tavsiya etiladi)
```

Umumiy serverda boshqa saytlarning nginx fayllariga tegmang — faqat o'zingizning
`qizlar-dokon.conf` faylingizni qo'shing va `nginx -t` bilan tekshiring.

## 8. Yangilash

```bash
cd APP_DIR
sudo git pull
sudo npm ci --omit=dev
sudo -u APP_USER npm run db:init
sudo systemctl restart qizlar-dokon
```

`restart` paytida systemd SIGTERM yuboradi — ilova joriy so'rovlarni tugatib, bazadan
to'g'ri uziladi (graceful shutdown).

## 9. Tekshiruv ro'yxati

- [ ] `ss -ltnp | grep APP_PORT` — faqat `127.0.0.1:APP_PORT` ko'rinadi
- [ ] `/api/health` — `"db":"ok"`
- [ ] Sayt ochiladi, katalog yuklanadi, buyurtma berish ishlaydi
- [ ] `/admin` ga kirish va buyurtma holatini o'zgartirish ishlaydi
- [ ] `.env` gitda yo'q, ruxsatlari `640`
