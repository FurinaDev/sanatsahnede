# SanatSahnede — Hostinger Node.js dağıtımı

SanatSahnede yalnızca statik bir Vite sitesi değildir. Express API, SQLite
veritabanı, oturum yönetimi, dosya yükleme uçları ve WebSocket gerçek zamanlı
özellikleri aynı Node.js sürecinde çalışır. Hostinger'da Express/Node.js
uygulaması olarak dağıtılmalıdır.

## Hostinger Build & Output ayarları

| Alan | Değer |
| --- | --- |
| Framework preset | Express.js |
| Node.js | 22.x (22.12 veya üzeri) |
| Root directory | `./` (repository root) |
| Package manager | npm |
| Build command | `npm run build` |
| Output directory | Boş bırakın; Express, `dist/` klasörünü kendisi sunar |
| Entry file | `server.cjs` |

`package.json` içindeki `start` komutu `node server.cjs` olarak tanımlıdır.
Hostinger ekranı ayrıca Start command gösteriyorsa `npm start` kullanın.
Yönetilen Hostinger Node.js web uygulamasında HTTP sunucusu `3000` portunda
dinlemelidir. Hostinger → Environment Variables alanında `PORT=3000` değerini
tanımlayın. **Panelde `PORT=3306` bırakmayın:** uygulama kodunun yanlış değeri
`3000` olarak düzeltmesi, Hostinger tarafındaki yönlendirme ayarını değiştirmez.
Değişkeni panelde düzelttikten sonra Apply changes ile kaydedin ve uygulamayı
yeniden başlatın. Bu proje SQLite kullandığı için MySQL `DB_PORT` ayarı
uygulama HTTP portunun yerine geçmez. Depoda Bun kilit dosyası bulunmadığından ve
`packageManager` alanı `npm` olarak tanımlandığından paket yöneticisi npm'dir.

## Neden server.cjs eklendi?

Hostinger/OpenLiteSpeed giriş dosyası için CommonJS uyumlu başlangıç dosyası
kullanılır. `server.cjs`, mevcut `npm run build` çıktısı olan
`dist-server/server.mjs` dosyasını dinamik olarak yükler. Böylece mevcut
TypeScript sunucu başlangıç mantığı korunur; API rotaları, WebSocket,
kimlik doğrulama ve uygulama modülleri yeniden yazılmaz.

`npm run build` iki çıktı üretir:

- `dist/`: Vite tarafından üretilen web arayüzü.
- `dist-server/server.mjs`: Express sunucusunun ESM üretim derlemesi.

## Dağıtımlar arasında verinin korunması

Hostinger her başarılı dağıtımı ayrı bir `hbuilds/versions/{build-id}/`
klasörüne koyar; `hbuilds/current` etkin sürümü işaret eder. Veritabanı ve
kullanıcı yüklemeleri bu sürüm klasörünün içinde tutulmamalıdır.

`server.cjs` varsayılan olarak aşağıdaki kalıcı konumları kullanır:

- SQLite: `$HOME/sanatsahnede-data/sanatsahnede.db`
- Yüklenen dosyalar: `$HOME/sanatsahnede-data/uploads/`

`SANATSAHNE_DATA_DIR` tanımlanırsa bu kök klasör kullanılır; göreli değerler
kullanıcı ana dizinine göre çözülür. İstenirse
`DATABASE_PATH` ve `UPLOAD_DIR` değişkenlerine ayrı ayrı mutlak yollar
verilebilir. Göreli DB/yükleme yolları üretimde sürüm klasörüne bağlanmasın
diye kalıcı varsayılanlara yönlendirilir.

**Önceden var olan bir SanatSahnede veritabanı veya yükleme klasörü varsa:**
Dağıtımdan önce mevcut dosyaların gerçek konumunu belirleyin ve Hostinger
Environment Variables alanında `DATABASE_PATH` ile `UPLOAD_DIR` değerlerini
bu mevcut konumlara ait mutlak yollar olarak girin. Yeni ve boş bir DB yoluna
geçmek eski veriyi silmez; ancak uygulamanın eski kayıtları görmemesine neden
olur. Bu yüzden mevcut DB yolunu doğrulamadan değiştirmeyin. Bu dağıtım
dosyaları mevcut dosyaları silmez veya üzerine yazmaz.

## WebSocket sınırı — önemli

SanatSahnede'nin mevcut mesajlaşma, topluluk, çevrimiçi durum ve yazıyor
bildirimleri `ws` üzerinden sunucuya gelen WebSocket bağlantıları kullanır.
Hostinger'ın yönetilen Node.js Web/Cloud hosting hizmeti gelen WebSocket
bağlantılarını desteklemez. Bu nedenle HTTP API, oturum açma, kayıt, ilan,
profil ve diğer REST işlevleri çalışabilse de WebSocket'e bağlı anlık olaylar
(çevrimiçi durumu, yazıyor bilgisi ve anlık mesaj/topluluk bildirimleri) bu
hosting türünde çalışmayabilir. Bu modüller depodan kaldırılmamıştır.

Bu anlık özelliklerin tamamının çalışması zorunluysa WebSocket kabul eden bir
Hostinger VPS veya harici bir gerçek zamanlı servis gerekir. Yönetilen Web/Cloud
Node.js hosting üzerinde tam destek varmış gibi kabul edilmemelidir.

## Üretim ortamı değişkenleri

Hostinger → Node.js website → Environment Variables alanında en azından:

- `NODE_ENV=production`
- `SESSION_SECRET`: rastgele, en az 32 karakterlik gizli değer
- `ENABLE_DEMO_QUICK_LOGIN=false`
- `PAYMENT_MODE=sandbox` (canlı ödeme açılana kadar)
- `SANATSAHNE_DATA_DIR`: isteğe bağlı; boş bırakılırsa home dizininde kalıcı klasör kullanılır.

Harita veya Gemini gibi isteğe bağlı entegrasyon anahtarlarını da aynı alana
ekleyebilirsiniz. `VITE_GOOGLE_MAPS_API_KEY` Vite build sırasında kullanıldığı
için build aşamasında tanımlanmalıdır.

## Veri güvenliği

- Bu dağıtım değişiklikleri uygulama özelliklerini veya modüllerini silmez.
- Başlangıç kodu veritabanını silmez, sıfırlamaz veya mevcut dosyanın üzerine
  yazmaz.
- Mevcut uygulama başlangıcı `initSchema` ve `seedDatabase` akışlarını
  kullanmaya devam eder. Kullanıcı tablosunda kayıt varsa normal başlangıç
  sırasında seed işlemi mevcut kullanıcı verisini temizlemez.
- `data/`, `uploads/` ve veritabanı yedeklerini dağıtımdan önce ayrıca
  yedeklemek iyi uygulamadır. Mevcut bir veri varsa DB ve upload yolları aynı
  eski kalıcı depolamaya işaret etmelidir.

## Dağıtım sonrası sağlık kontrolü

Dağıtım ve yeniden başlatmadan sonra önce `https://alanadiniz/healthz`
adresini açın. `200 OK` ve `ok: true` dönmesi, Hostinger yönlendirmesinin Node.js
sunucusuna ulaştığını doğrular. Ardından `/api/health` adresini kontrol edin;
bu uç nokta ayrıca SQLite bağlantısını ve şema sürümünü doğrular.

- `/healthz` de 504 veriyorsa istek Node.js uygulamasına ulaşmıyordur. Hostinger
  panelinde uygulama durumu, `PORT=3000`, Express preset, root directory ve
  entry file ayarlarını kontrol edin.
- `/healthz` çalışıp `/api/health` 503 veriyorsa sorun veritabanı dosyası veya
  kalıcı veri dizini tarafındadır.
- İki kontrol de çalışıp ana sayfa başarısız oluyorsa frontend build çıktısını
  ve CDN/yönlendirme katmanını inceleyin.

Runtime loglarında artık `[HTTP]` satırları kök sayfa, sağlık kontrolleri ve
500+ yanıtlar için istek yolu, durum kodu ve süreyi gösterir. Gizli başlıklar,
çerezler ve sorgu parametreleri loglanmaz.
