# Seçmece

İkiden birini seçtiren eleme turnuvası sitesi. Kullanıcılar turnuvaları oynar, her turda iki seçenekten birini seçer;
sonuçlar tüm oyunculardan toplanarak genel sıralama oluşturulur. Üye olan herkes resim yükleyerek kendi turnuvasını yayınlayabilir.
Next.js 15 (App Router) + TypeScript + Prisma + PostgreSQL.

## Özellikler

- **Keşfet:** kategori filtresi, arama, popüler / en yeni sıralaması, sayfalama, rastgele turnuva
- **Oyna:** 4 ve üzeri seçenekli (üst sınırsız) eleme, tur tabelası, ilerleme çubuğu, geri al, klavye (← / →)
- **Sonuç:** şampiyon ekranı, bu oyundaki sıralama, sonucu kopyalama
- **Turnuva sayfası:** kategori, oynanma sayısı, oluşturan kişi, Oyna / Kaydet / Paylaş / CSV indir, benzer turnuvalar
  - **Sıralama sekmesi:** şampiyonluk ve kazanma oranı çubukları, seçenek arama, sayfa başına 10/20/50, sayfalama ve sayfaya git
  - **Yorumlar sekmesi:** üyeler yorum yazar; yazan kişi ya da turnuva sahibi silebilir
- **Turnuva oluştur / düzenle:** sürükle-bırak resim yükleme (tarayıcıda küçültülür), resimsiz seçenekler, 10 kategori;
  sahibi sonradan seçenek ekleyip silebilir, adları ve sırayı değiştirebilir, resim ekleyip değiştirip kaldırabilir
- **Turnuvalarım:** kendi turnuvaların (düzenle, sil) ve kaydettiklerin
- **Profil menüsü:** seviye, rozet (Bronz → Gümüş → Altın → Elmas), XP çubuğu, günlük giriş ödülü (+10 XP), açık/koyu tema
- **XP:** günlük giriş +10, turnuva bitirme +5, test çözme +5, yorum +2 (oynama ve yorumdan günde en fazla ~100 XP), oyun yayınlama +50
- **Ayarlar (/ayarlar):** profil fotoğrafı, kullanıcı adı, profil adresi (30 günde bir), biyografi, sosyal bağlantılar,
  herkese açık profil, sıralamaları bulanık gösterme, şifre değiştirme, hesap silme
- **Herkese açık profil (/u/adres):** seviye, biyografi, sosyal bağlantılar, kullanıcının turnuva ve testleri
- **Oynama geçmişi (/gecmis)**
- **Testler:** kişilik testleri (her cevap bir sonuca puan verir) ve bilgi testleri (doğru sayısına göre sonuç, cevap anahtarı);
  sonuç sunucuda hesaplanır, "çözenlerin %X'i bu sonucu aldı" istatistiği; üyeler kapak, soru ve sonuç resimleriyle test oluşturur
- **Tier listler:** üyeler şablon oluşturur (resimler + varsayılan S-F satırları); herkes resimleri sürükleyip bırakarak
  (fare, dokunmatik ve klavye) kendi listesini yapar, satırları düzenler, PNG olarak indirir ya da kaydedip paylaşır;
  kayıtlı listelerin ortalamasıyla topluluk sıralaması oluşur
- **Yüksek mi Alçak mı:** il nüfuslarıyla mini oyun
- Üyelik: kullanıcı adı + şifre (bcrypt), httpOnly oturum çerezi. Oynamak için üyelik gerekmez.

## Kurulum (Windows)

Gerekenler: Node.js 20+, Docker Desktop (PostgreSQL için).

```powershell
cd $HOME\source\secmece
copy .env.example .env
docker compose up -d          # PostgreSQL'i 5433 portunda başlatır
npm install
npx prisma db push            # tabloları oluşturur
npm run db:seed               # 6 hazır turnuvayı yükler
npm run dev                   # http://localhost:3000
```

**Güncelleme aldıysan** (yeni tablolar ve alanlar eklendiyse) sadece şunu çalıştır; veriler silinmez:

```powershell
npx prisma db push
```

**Hazır testleri büyütmek** (16-17 soru, 10 sonuç; eski sorular ve istatistikler kalır): `npm run testler`

**Hazır turnuvaları bir hesaba devretmek** (sahibi düzenleyip resim ekleyebilsin diye):

```powershell
npm run devret -- kullanici_adin
```

**Sahibi olmayan ("Seçmece seçkisi") turnuvaları silmek:** önce `npm run temizle` ile listeyi gör,
sonra `npm run temizle -- --sil` ile sil.

**Admin yapmak:** `npm run admin -- kullanici_adin` (kaldırmak için sonuna `--kaldir`, adminleri görmek için yalnızca `npm run admin`).
Admin her turnuvayı, testi, tier list'i, kayıtlı listeyi ve yorumu düzenleyip silebilir; profil menüsündeki
**Admin paneli** (`/admin`) her şeyi tek yerde listeler. Yüksek mi Alçak mı türleri veritabanında tutulur ve
yalnızca admin panelinden eklenip düzenlenir; hazır 7 tür `npm run db:seed` ile yüklenir.

Sandık Arena da aynı anda çalışıyorsa ikinci projeyi `npm run dev -- -p 3001` ile başlat.

## Yapı

```
prisma/schema.prisma     User, Session, Tournament, Item, Image, Play
prisma/seed.ts           hazır turnuvalar
src/lib/bracket.ts       turnuva kuralları (tur adları, maç istatistiği hesabı) — sunucu ve istemci ortak
src/lib/queries.ts       turnuva listeleme sorgusu
src/app/api/
  auth/{register,login,logout}
  tournaments            POST: turnuva oluştur (resimler base64 JPEG/PNG/WebP/GIF, en fazla 400 KB; hareketliler 10 MB)
  tournaments/[id]       PATCH: düzenle, DELETE: sil (yalnızca sahibi)
  tournaments/[id]/results   POST: bir oynamanın sonucu
  tournaments/[id]/comments  POST: yorum yaz
  tournaments/[id]/bookmark  POST: kaydet / kaydı kaldır
  tournaments/[id]/csv       GET: sıralamayı CSV olarak indir
  comments/[id]          DELETE: yorumu sil
  me/avatar              POST: profil fotoğrafı yükle / kaldır
  tierlists              POST: tier list şablonu oluştur
  tierlists/[id]         PATCH: düzenle, DELETE: sil (yalnızca sahibi)
  tierlists/[id]/rankings     POST: kendi listeni kaydet
  tierlists/rankings/[rid]    DELETE: kayıtlı listeyi sil (yalnızca sahibi)
  quizzes                POST: test oluştur
  quizzes/[id]           PATCH: testi düzenle, DELETE: testi sil (yalnızca sahibi)
  quizzes/[id]/submit    POST: cevapları gönder, sonucu sunucuda hesapla
  images/[id]            resimleri veritabanından sunar
src/app/                 sayfalar: /, /t/[id] (turnuva sayfası), /t/[id]/oyna, /t/[id]/duzenle, /olustur, /benim,
                         /u/[adres], /ayarlar, /gecmis, /testler, /test/[id], /test/[id]/duzenle, /test/olustur, /tierlist, /tierlist/[id], /tierlist/[id]/topluluk,
                         /tierlist/r/[id], /tierlist/olustur, /yuksek-alcak, /giris, /kayit, /rastgele
```

## İstatistikler nasıl hesaplanıyor?

Bir oynamanın sonucu, şampiyon başta olmak üzere elenme sırasının tersiyle gönderilir
(şampiyon, finalde kaybeden, yarı finalde kaybedenler, ...). Sunucu her seçeneğin bu oyunda kaç maç kazandığını sıradaki
yerinden hesaplar: N kişilik turnuvada şampiyon log2(N) maç kazanır; k. sıradaki seçenek
2^⌈log2(k+1)⌉ kişilik turda elenmiştir. Sunucu, sonucun bu turnuvaya ait, tekrarsız ve 2'nin kuvveti uzunlukta olduğunu doğrular.

## Bilinen sınırlar

- Sonuçlar istemciden gelir; kötü niyetli biri sahte sonuç gönderebilir. Gerçek yayında hız sınırlama (rate limiting) ve
  oynama başına sunucu tarafı eşleşme kaydı eklenmeli.
- Resimler veritabanında saklanır; çok büyüyen bir sitede S3 gibi bir nesne depolamaya taşınmalı.
- Yüklenen resimler için içerik denetimi (moderasyon) yoktur.
