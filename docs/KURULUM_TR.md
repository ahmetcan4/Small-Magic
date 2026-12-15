# Ethereal Requiem — Kurulum Kılavuzu (Türkçe)

**Sürüm:** 1.0.0  
**Kimlik:** Ethereal Requiem — Anime Magic Sandbox RPG

---

## 1. Sistem Gereksinimleri

### Web Sürümü
- **Tarayıcı:** Güncel Google Chrome, Microsoft Edge veya Mozilla Firefox (WebGL 2 etkin).
- **Donanım:** Intel Core i3-9100F veya üzeri, NVIDIA GTX 1050 Ti (4 GB) veya eşdeğeri GPU, 8–16 GB RAM, 1920x1080 ekran.

### Windows Masaüstü Sürümü (Tauri 2)
- **İşletim Sistemi:** Windows 10 veya Windows 11 (64-bit).
- **Geliştirme Ortamında Derleme Araçları:** Node.js 20+, Rust (`rustup` / `cargo`), Microsoft C++ Build Tools (MSVC) ve WebView2 Runtime.

---

## 2. Web Sürümü Kurulumu ve Çalıştırma

1. Proje dizininde bağımlılıkları yükleyin:
   ```bash
   npm install
   ```
2. Geliştirme sunucusunu başlatın (varsayılan port `3000`):
   ```bash
   npm run dev
   ```
3. Tarayıcınızda `http://localhost:3000` adresini açın.
4. Üretim derlemesi (Production Web Build) oluşturmak için:
   ```bash
   npm run build
   ```
   Derlenen dosyalar `dist/` klasörüne çıkarılır.

---

## 3. Windows Masaüstü (.exe / .msi) Derleme Adımları

Masaüstü sarmalayıcısı `desktop/src-tauri` dizininde yer almaktadır. Windows 10/11 64-bit bir bilgisayarda kurulum dosyasını ve çalıştırılabilir `.exe` dosyasını derlemek için:

1. Rust ve Tauri CLI kurulumunu doğrulayın:
   ```bash
   rustup update
   npm install -g @tauri-apps/cli@^2.0.0
   ```
2. Web üretim paketini oluşturun ve Tauri derlemesini başlatın:
   ```bash
   npm run build
   cd desktop
   tauri build
   ```
3. Derleme tamamlandığında Windows x64 çıktıları şu yollarda oluşturulur:
   - Tekil çalıştırılabilir dosya: `desktop/src-tauri/target/release/ethereal-requiem.exe`
   - Kurulum paketi (NSIS / MSI): `desktop/src-tauri/target/release/bundle/`

> **Not:** Masaüstü sürümü kayıt dosyalarını tarayıcıdan bağımsız olarak yerel dosya sisteminde (`%APPDATA%\com.etherealrequiem.game\saves\`) saklar ve tamamen çevrimdışı çalışır.

---

## 4. Testleri Çalıştırma

Otomatik test paketini çalıştırmak için:
```bash
npm test
```
Tip kontrolü için:
```bash
npm run lint
```
