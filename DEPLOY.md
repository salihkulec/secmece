# Seçmece'yi Vercel'e Kurma (canlı link)

Site, veritabanı senin bilgisayarında (Docker) olduğu için şu an sadece sende çalışıyor.
İnternetten herkesin açabilmesi için (1) bulutta bir veritabanı, (2) kodun GitHub'a yüklenmesi,
(3) Vercel'e bağlanması gerekir. Hepsi ücretsiz yapılabilir. Adımlar:

## 1) Bulut veritabanı (Neon — ücretsiz)
1. https://neon.tech adresine gir, GitHub ile ücretsiz hesap aç.
2. "Create project" → bir isim ver (secmece), bölge olarak Frankfurt (eu-central) seç.
3. Açılan "Connection string"i kopyala. Şuna benzer:
   `postgresql://kullanici:parola@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`

## 2) Tabloları ve örnek içeriği buluta kur (bir kez, kendi bilgisayarından)
PowerShell'de, proje klasöründe (bağlantı metnini kendininkiyle değiştir):

    $env:DATABASE_URL="BURAYA_NEON_BAGLANTISI"
    npx prisma db push
    npm run db:seed
    npm run admin -- secmece_admin

> Not: Buluttaki veritabanı boş başlar. Bilgisayarındaki mevcut turnuva/testler otomatik gelmez;
> örnekler seed ile gelir, gerisini canlı sitede yeniden oluşturabilirsin.

## 3) Kodu GitHub'a yükle
GitHub'da yeni bir boş depo aç (örn. "secmece", private olabilir). Sonra proje klasöründe:

    git init
    git add .
    git commit -m "Secmece"
    git branch -M main
    git remote add origin https://github.com/KULLANICI_ADIN/secmece.git
    git push -u origin main

> `.env` dosyası .gitignore'da, yani parolan GitHub'a gitmez. Doğru.

## 4) Vercel'e bağla
1. https://vercel.com adresine GitHub ile gir.
2. "Add New… → Project" → secmece deposunu "Import" et.
3. "Environment Variables" bölümüne ekle:
   - Name: `DATABASE_URL`
   - Value: Neon bağlantı metni (2. adımdakiyle aynı)
   - İkinci değişken: Name `SITE_URL`, Value sitenin adresi (örn. `https://secmece.com`). Site haritası ve paylaşım önizlemesi bunu kullanır.
4. "Deploy" de. Birkaç dakikada `https://secmece-xxx.vercel.app` gibi bir link çıkar.

## Sonrası
- Kodda değişiklik yapınca `git push` yeterli; Vercel otomatik yeniden yayınlar.
- Veritabanı şeması değişirse (yeni özellik) kodu göndermeden önce `npm run canli` yaz ve Neon bağlantısını yapıştır.
- Resimler veritabanında tutuluyor; Neon ücretsiz katmanı demo için yeterli.
