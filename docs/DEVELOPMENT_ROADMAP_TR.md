# Small Magic — Geliştirme Yol Haritası

> Bu belge mevcut depodaki kodun üzerine kurulacak geliştirme planıdır. Hedef: Small Magic benzeri fizik laboratuvarını, anime esintili özgün büyüleri ve daha sonra RPG/açık dünya katmanını tek bir web + Windows kod tabanında birleştirmek.

## 1. Mimari karar

- **Ana oyun çalışma zamanı:** Three.js + Rapier3D.
- **Web:** Vite uygulaması.
- **Windows:** Tauri 2, aynı web oyununu paketler.
- **Godot klasörü:** Şimdilik korunur; ana oyun döngüsüne bağlanmaz ve silinmez. İleride ayrı bir prototip olarak değerlendirilebilir.
- **Veri formatı:** Kayıtlar ve özel büyüler doğrulanmış, sürümlenmiş JSON verisi olarak saklanır. Özel büyüler `.er-spell` uzantısıyla içe/dışa aktarılır; içe aktarılan dosya hiçbir kod çalıştıramaz.

## 2. Mevcut kodun ilk değerlendirmesi

- Rapier3D dünyası, heightfield arazi collider'ı, dinamik kutular, impulslar ve alan kuvvetleri mevcut.
- Nesne tutma artık hedefe ışınlama yerine sönümlü spring kuvveti kullanıyor; raycast hedef seçimi ilk görünen yüzeyi esas alıyor.
- Yıkım parçaları için 48 elemanlı sınırlı Rapier rigid-body havuzu eklendi; parçalar çarpışıyor, zemine düşüyor ve süre sonunda uyutularak yeniden kullanılıyor.
- Kuvvet sistemlerinin kullandığı kayıtlı kütle artık collider oluşturulduktan sonra Rapier'in çözdüğü gerçek gövde kütlesinden alınıyor.
- Su/buz dönüşümünde collider sürtünmesi ve esnekliği de malzemeyle birlikte güncelleniyor; eriyen buz bloklarının görünümü de yeni duruma uyarlanıyor.
- Malzeme sistemi sıcaklık, yanma, ıslanma, donma ve elektriklenme sayaçlarını takip ediyor. Bu iyi bir oyun simülasyonu başlangıcı; gerçek termodinamik veya akışkan simülasyonu olarak sunulmamalı.
- Yıkım parçaları şu an önceden ayrılmış görsel havuzunda hız/ömür ile güncelleniyor. İlk fizik laboratuvarı aşamasında kritik parçalar Rapier rigid body olmalı; uzak ve küçük parçalar performans için görsel parçacık kalabilir.
- Dünya varlıklarında toon materyalleri bulunuyor. Hedef görsel yön, fizik gerçekçiliğini korurken daha doğal PBR materyal, ışık, gölge ve çevresel yansıma kullanmak.
- Büyü sistemi, anime esintili büyüler ve node graph altyapısı zaten bulunuyor. Bunları sıfırdan kopyalamak yerine fizik sistemiyle güvenilir biçimde entegre etmek gerekiyor.

## 3. Geliştirme aşamaları

### Aşama 0 — Güvenli temel ve kalite kapısı
- Ayrı geliştirme branch'i kullan.
- TypeScript kontrolü, birim testleri ve production build'i çalıştır.
- Hata veren mevcut testleri yeni özelliklerden ayrı raporla.
- Ana branch'e doğrudan ve geri dönüşsüz değişiklik yapma.

**Kabul kriteri:** `lint`, `test` ve `build` komutlarının sonuçları raporlanmış olmalı.

### Aşama 1 — Fizik laboratuvarı dikey dilimi
- Küp, küre, varil, tahta kasa, taş, metal, cam ve buz nesneleri.
- Raycast ile hedef seçimi.
- Fizik tabanlı tutma: spring/joint veya kuvvet kontrollü takip; nesne ışınlanmamalı.
- Fırlatma, itme, çekme, döndürme ve çarpışma tepkileri.
- Malzemeye göre kütle, sürtünme, esneklik ve dayanıklılık.
- Nesne sayısı ve aktif rigid body bütçesi; uyuyan gövdeler ve mesafeye göre LOD.

**Kabul kriteri:** Oyuncu bir nesneyi seçip kaldırabilmeli, engellerin etrafında taşıyabilmeli, bırakabilmeli ve fırlatabilmeli. Nesne zemine ve diğer nesnelere Rapier çarpışmalarıyla tepki vermeli.

### Aşama 2 — Element etkileşimleri
- Ateş: yanıcı yüzeyleri tutuşturma, zamanla hasar, suyla sönme.
- Su: alan/kap hacmi yaklaşımı, ıslatma, ateşi söndürme ve elektrik iletimi.
- Buz: suyu dondurma, kaygan yüzey, buz engeli ve ısı ile çözülme.
- Yıldırım: metal ve ıslak yüzeyler boyunca zincirleme iletim.
- Rüzgâr: kütleye göre kuvvet, hafif nesnelerde daha yüksek ivme.
- Toprak: taş/kum bariyeri, parçalama ve zemin etkileşimi.

İlk sürümde su için sınırlı parçacık/ızgara veya sığ su yaklaşımı kullanılabilir. Tam SPH akışkan simülasyonu bu aşamanın zorunlu hedefi değildir.

**Kabul kriteri:** Her element en az iki malzemeyle görünür ve test edilebilir bir çevresel reaksiyon üretmeli.

### Aşama 3 — Fizik tabanlı yıkım
- Önceden tanımlı kırılma parçaları ve bağlantı noktaları.
- Kırılma anında gerçek Rapier gövdelerine dönüşen yakın parçalar.
- Uzak parçalar için havuzlanmış görsel debris.
- Darbe enerjisine göre hasar; malzemeye göre kırılma eşiği.
- Patlama kuvveti ve çevre nesnelerine zincirleme etki.

**Kabul kriteri:** Kasa, cam ve taş farklı biçimde kırılmalı; parçalar çarpışabilmeli ve yerde durabilmeli.

### Aşama 4 — Büyü laboratuvarı
- Node graph: element, şekil, hareket, tetikleyici, alan, koşul, değiştirici ve sonuç düğümleri.
- Büyü maliyeti, menzil, bekleme süresi ve kararlılık sınırları.
- Önizleme/test alanı.
- Büyü kaydetme, çoğaltma, yeniden adlandırma, içe/dışa aktarma.
- `.er-spell` dosyalarında şema sürümü, boyut sınırı, düğüm sınırı, izinli düğüm listesi ve bağlantı doğrulaması.
- İçe aktarılan dosyalarda script/eval/harici kod çalıştırma kesinlikle yok.

**Kabul kriteri:** Kullanıcı en az iki element ve bir davranış düğümüyle yeni büyü kurup laboratuvarda deneyebilmeli; dosyayı dışa aktarıp tekrar içe alabilmeli.

### Aşama 5 — Anime esintili özgün büyüler
- Void Sever
- Astral Singularity
- Crimson Phoenix
- Heaven's Thunder
- Absolute Zero
- Eclipse Dominion
- Phantom Afterimage
- Celestial Dragon
- Infinite Barrier
- Soul Ascension

Bunlar belirli anime karakterlerinin birebir kopyası olmayacak; türün görsel dilinden ilham alan özgün tasarımlar olacak. Her büyünün çevre fiziğiyle etkileşimi bulunmalı.

### Aşama 6 — RPG ve açık dünya
- Karakter hareketi, animasyon, kamera ve ekipman.
- Düşman yapay zekâsı, boss davranışları ve görevler.
- Seviye, yetenek, büyü ustalığı ve ekipman ilerlemesi.
- Bölge/chunk yükleme, kayıt sistemi ve çevresel etkileşim.
- Fizik laboratuvarı mekanikleri savaş alanında da çalışmalı.

Bu aşama, fizik laboratuvarı ve büyü sistemleri kararlı hâle gelmeden başlamamalı.

### Aşama 7 — Web ve Windows paketleme
- Web build ve Tauri Windows NSIS/MSI paketleri.
- Çevrimdışı tek oyunculu masaüstü deneyimi.
- Hata raporlama, kayıt yedekleme ve ayarların korunması.
- Temiz Windows kurulumunda açılış testi.

**Kabul kriteri:** Web build başarılı olmalı; Windows paketleri üretilebilmeli ve temiz Windows ortamında başlatma doğrulanmalı.

## 4. Performans hedefi

Hedef test sistemi: Intel i3-9100F, GTX 1050 Ti 4 GB, 16 GB RAM, 1920×1080.

- Öncelik: 1080p düşük/orta ayarlarda en az 30 FPS.
- Fizik sabit zaman adımı ve sınırlı solver yüküyle çalışmalı.
- Yakın çevrede sınırlı sayıda aktif dinamik rigid body; uzak cisimlerde uyku/LOD.
- Yıkım parçaları havuzlanmalı ve ömür sonunda geri kullanılmalı.
- Gölge çözünürlüğü, render scale, bloom ve parçacık sayısı ayarlanabilir olmalı.
- Performans hedefi gerçek cihazda ölçülmeden garanti edilmiş sayılmamalı.

## 5. Çalışma kuralları

1. Her aşama küçük, gözden geçirilebilir commit'lere bölünür.
2. Mevcut çalışan sistemler sebepsiz yere silinmez.
3. Yeni mekanik önce test edilir, sonra ana oyun döngüsüne bağlanır.
4. Build/test sonucu görülmeden "çalışıyor" veya "EXE hazır" denmez.
5. Kullanıcıya her aşamada hangi dosyaların değiştiği, neyin test edildiği ve hangi eksiklerin kaldığı açıkça bildirilir.
