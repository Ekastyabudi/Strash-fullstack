import React, { useState, useRef } from 'react';

const EducationView = () => {
  const [selectedCategory, setSelectedCategory] = useState('anorganik');
  const [arrowHover, setArrowHover] = useState(false); // Untuk tombol 'Mulai Belajar'
  const [hoveredCard, setHoveredCard] = useState(null); // Untuk efek hover pada kartu kategori
  const eduRef = useRef(null); // Untuk scroll ke bagian kategori

  return (
    // section utama tidak perlu padding-top, karena header di dalamnya yang akan mengatur
    <section className="bg-white min-h-screen pt-0 z-10 font-nunito">
      {/* Hero Section */}
      {/* Mengatur padding-top di sini agar konten tidak tertutup fixed navbar.
          Asumsi navbar memiliki tinggi sekitar 96px (h-24) untuk md dan 128px (h-32) untuk lg.
          pt-[6rem] = 96px, md:pt-[8rem] = 128px */}
      <header className="max-w-full mx-auto flex flex-col md:flex-row items-center gap-6">
        <section className="flex-1 flex flex-col gap-4 w-full md:gap-2">
          <span className="text-xs md:text-sm text-[#2C6B3F] font-semibold tracking-widest mb-2">
            EDUKASI Strash
          </span>
          <h1 className="text-3xl md:text-4xl max-w-sm font-extrabold text-[#2C6B3F] leading-[2.5rem] md:leading-[3.5rem] mb-2">
            Edukasi Pemilahan Sampah
          </h1>
          <p className="text-[#2C6B3F] text-sm md:text-base mb-4 max-w-lg">
            Pelajari cara memilah sampah dengan benar untuk menciptakan
            lingkungan yang lebih bersih dan berkelanjutan.
          </p>
          <button
            className="w-max bg-white border border-[#2C6B3F] text-[#2C6B3F] font-semibold rounded-lg px-5 py-3 flex items-center gap-3 hover:bg-[#2C6B3F] hover:text-white transition"
            onMouseEnter={() => setArrowHover(true)}
            onMouseLeave={() => setArrowHover(false)}
            onClick={() => {
              if (eduRef.current) {
                eduRef.current.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center',
                });
              }
            }}
          >
            Mulai Belajar
            <img
              src={
                arrowHover
                  ? '/images/icons/Arrow-Right-2.svg'
                  : '/images/icons/Arrow-Right.svg'
              }
              alt="Arrow"
              className="w-4 h-4"
            />
          </button>
        </section>
        <figure className="hidden md:flex flex justify-center items-center">
          <img
            src="/images/general/Splash-Screen-6.png"
            alt="Laptop"
            className="max-w-xs md:max-w-md lg:max-w-lg w-full"
          />
        </figure>
      </header>

      {/* Kategori Sampah */}
      {/* Container ini memiliki padding-left/right dan margin-top yang besar di screenshot */}
      <nav className="w-full mx-auto grid grid-cols-1 md:grid-cols-2 gap-4 mt-12 mb-8">
        {' '}
        {/* Adjusted columns to 2 */}
        {[
          {
            key: 'anorganik',
            label: 'Anorganik',
            icon: '/images/icons/Plastic.svg',
            iconActive: '/images/icons/Plastic-2.svg',
          },
          {
            key: 'organik',
            label: 'Organik',
            icon: '/images/icons/Organic.svg',
            iconActive: '/images/icons/Organic-2.svg',
          },
        ].map(cat => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setSelectedCategory(cat.key)}
            onMouseEnter={() => setHoveredCard(cat.key)}
            onMouseLeave={() => setHoveredCard(null)}
            className={`flex flex-col items-center justify-center w-full h-32 rounded-2xl font-semibold border-2 shadow transition gap-3
              ${
                selectedCategory === cat.key // Warna aktif
                  ? 'bg-[#2C6B3F] text-white border-[#2C6B3F]'
                  : hoveredCard === cat.key // Warna hover (tetap hijau border, teks putih)
                    ? 'bg-[#2C6B3F] text-white border-[#2C6B3F]'
                    : 'bg-white text-[#2C6B3F] border-[#2C6B3F]' // Warna default: putih, border hijau, teks hijau
              }
            `}
          >
            <img
              src={
                selectedCategory === cat.key || hoveredCard === cat.key
                  ? cat.iconActive
                  : cat.icon
              }
              alt={cat.label}
              className="h-7 w-7 mb-2"
            />
            <span className="text-lg">{cat.label}</span>
          </button>
        ))}
      </nav>

      {/* Section Dinamis Berdasarkan Kategori */}
      {/* Padding horizontal section ini juga disesuaikan agar sama dengan nav kategori */}
      <section ref={eduRef} className="w-full mx-auto mb-12">
        {' '}
        {/* Adjusted px */}
        <h2 className="text-xl md:text-2xl font-bold text-[#2C6B3F] mb-2">
          {selectedCategory === 'anorganik'
            ? 'Anorganik'
            : selectedCategory === 'organik'
              ? 'Organik'
              : ''}
        </h2>
        <p className="text-[#2C6B3F] mb-6 text-sm md:text-base">
          {selectedCategory === 'anorganik' &&
            'Sampah anorganik adalah sampah yang tidak dapat terurai secara alami. Pemilahan yang tepat membantu proses daur ulang dan mengurangi pencemaran lingkungan.'}
          {selectedCategory === 'organik' &&
            'Sampah organik dapat dikompos menjadi pupuk yang bermanfaat untuk tanaman. Pengomposan mengurangi volume sampah dan menghasilkan nutrisi untuk tanah.'}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {selectedCategory === 'anorganik' && (
            <>
              <article className="bg-white rounded-xl shadow p-0 flex flex-col overflow-hidden">
                <figure>
                  <img
                    src="/images/general/Plastic-1.jpg"
                    alt="Jenis Sampah Anorganik"
                    className="w-full h-56 md:h-64 object-cover"
                  />
                </figure>
                <section className="flex-1 p-6 flex flex-col justify-center">
                  <h3 className="font-bold text-[#2C6B3F] text-lg mb-1">
                    Jenis-jenis Sampah Anorganik
                  </h3>
                  <p className="text-[#2C6B3F] text-sm md:text-base">
                    Sampah anorganik terdiri dari berbagai jenis seperti
                    plastik, logam, kaca, dan kertas. Material ini membutuhkan
                    waktu sangat lama untuk terurai dan sebaiknya didaur ulang
                    untuk mengurangi dampak lingkungan.
                  </p>
                </section>
              </article>
              <article className="bg-white rounded-xl shadow p-0 flex flex-col overflow-hidden">
                <img
                  src="/images/general/Metal-1.jpg"
                  alt="Cara Memilah Sampah Anorganik"
                  className="w-full h-56 md:h-64 object-cover"
                />
                <div className="flex-1 p-6 flex flex-col justify-center">
                  <h3 className="font-bold text-[#2C6B3F] text-lg mb-1">
                    Cara Memilah Sampah Anorganik
                  </h3>
                  <p className="text-[#2C6B3F] text-sm md:text-base">
                    Pisahkan sampah anorganik berdasarkan jenisnya (plastik,
                    logam, kaca, kertas). Bersihkan dari sisa makanan atau
                    kontaminan. Pastikan dalam keadaan kering sebelum
                    dikumpulkan untuk didaur ulang.
                  </p>
                </div>
              </article>
              <article className="bg-white rounded-xl shadow p-0 flex flex-col overflow-hidden">
                <img
                  src="/images/general/Paper-3.jpg"
                  alt="Dampak Sampah Anorganik"
                  className="w-full h-56 md:h-64 object-cover"
                />
                <div className="flex-1 p-6 flex flex-col justify-center">
                  <h3 className="font-bold text-[#2C6B3F] text-lg mb-1">
                    Dampak Sampah Anorganik
                  </h3>
                  <p className="text-[#2C6B3F] text-sm md:text-base">
                    Sampah anorganik yang tidak dikelola dengan baik dapat
                    mencemari tanah, air, dan udara. Butuh ratusan hingga ribuan
                    tahun untuk terurai secara alami. Daur ulang adalah solusi
                    terbaik untuk mengelola sampah anorganik.
                  </p>
                </div>
              </article>
              <article className="bg-white rounded-xl shadow p-0 flex flex-col overflow-hidden">
                <img
                  src="/images/general/Glass-4.jpg"
                  alt="Tips Mengurangi Sampah Anorganik"
                  className="w-full h-56 md:h-64 object-cover"
                />
                <div className="flex-1 p-6 flex flex-col justify-center">
                  <h3 className="font-bold text-[#2C6B3F] text-lg mb-1">
                    Tips Mengurangi Sampah Anorganik
                  </h3>
                  <p className="text-[#2C6B3F] text-sm md:text-base">
                    Kurangi penggunaan barang sekali pakai. Pilih produk yang
                    bisa digunakan berulang kali. Dukung program daur ulang
                    dengan memilah sampah dan menyerahkannya ke bank sampah atau
                    pengepul.
                  </p>
                </div>
              </article>
            </>
          )}
          {selectedCategory === 'organik' && (
            <>
              <article className="bg-white rounded-xl shadow p-0 flex flex-col overflow-hidden">
                <img
                  src="/images/general/Organic-1.jpg"
                  alt="Jenis-jenis Sampah Organik"
                  className="w-full h-56 md:h-64 object-cover"
                />
                <div className="flex-1 p-6 flex flex-col justify-center">
                  <h3 className="font-bold text-[#2C6B3F] text-lg mb-1">
                    Jenis-jenis Sampah Organik
                  </h3>
                  <p className="text-[#2C6B3F] text-sm md:text-base">
                    Sampah organik meliputi sisa makanan (sayur, buah, nasi),
                    daun kering, ranting, limbah taman, ampas kopi, dan cangkang
                    telur. Semua bahan ini dapat diproses menjadi kompos yang
                    kaya nutrisi.
                  </p>
                </div>
              </article>
              <article className="bg-white rounded-xl shadow p-0 flex flex-col overflow-hidden">
                <img
                  src="/images/general/Organic-2.jpg"
                  alt="Cara Memilah Sampah Organik"
                  className="w-full h-56 md:h-64 object-cover"
                />
                <div className="flex-1 p-6 flex flex-col justify-center">
                  <h3 className="font-bold text-[#2C6B3F] text-lg mb-1">
                    Cara Memilah Sampah Organik
                  </h3>
                  <p className="text-[#2C6B3F] text-sm md:text-base">
                    Pisahkan sampah organik dari non-organik. Potong menjadi
                    bagian lebih kecil untuk mempercepat pengomposan. Hindari
                    memasukkan daging, tulang, atau makanan berminyak. Jaga
                    kelembaban yang seimbang.
                  </p>
                </div>
              </article>
              <article className="bg-white rounded-xl shadow p-0 flex flex-col overflow-hidden">
                <img
                  src="/images/general/Organic-3.jpg"
                  alt="Dampak Sampah Organik"
                  className="w-full h-56 md:h-64 object-cover"
                />
                <div className="flex-1 p-6 flex flex-col justify-center">
                  <h3 className="font-bold text-[#2C6B3F] text-lg mb-1">
                    Dampak Sampah Organik
                  </h3>
                  <p className="text-[#2C6B3F] text-sm md:text-base">
                    Sampah organik yang tidak dikelola dapat menimbulkan bau dan
                    mencemari lingkungan. Dengan mengolahnya menjadi kompos,
                    kita dapat mengurangi limbah dan menghasilkan pupuk alami.
                  </p>
                </div>
              </article>
              <article className="bg-white rounded-xl shadow p-0 flex flex-col overflow-hidden">
                <img
                  src="/images/general/Organic-4.jpg"
                  alt="Tips Mengelola Sampah Organik"
                  className="w-full h-56 md:h-64 object-cover"
                />
                <div className="flex-1 p-6 flex flex-col justify-center">
                  <h3 className="font-bold text-[#2C6B3F] text-lg mb-1">
                    Tips Mengelola Sampah Organik
                  </h3>
                  <p className="text-[#2C6B3F] text-sm md:text-base">
                    Kurangi limbah organik dengan mempraktikkan pola makan yang
                    efisien, seperti membeli bahan makanan secukupnya dan
                    mengolah sisa makanan menjadi kompos. Selain itu, manfaatkan
                    limbah organik rumah tangga untuk pupuk alami agar limbah
                    tidak terbuang sia-sia dan lingkungan tetap terjaga.
                  </p>
                </div>
              </article>
            </>
          )}
        </div>
      </section>

      {/* Tips Pemilahan Sampah */}
      <section className="w-full mx-auto">
        <h2 className="text-xl md:text-2xl font-bold text-[#2C6B3F] mb-4">
          Tips Pemilahan Sampah
        </h2>
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-6">
          <article className="bg-white border border-[#2C6B3F] rounded-lg p-6 flex flex-col items-start gap-2">
            <figure
              className="rounded-full p-4 mb-4 flex items-center justify-center"
              style={{ background: '#2c6b3f' }}
            >
              <img
                src="/images/icons/Sort.svg"
                alt="Sort"
                className="w-6 h-6"
              />
            </figure>
            <h4 className="font-bold text-[#2C6B3F] text-xl mb-1">
              Pilah dari Sumbernya
            </h4>
            <p className="text-[#2C6B3F] text-sm md:text-base">
              Mulailah memilah sampah sejak di rumah supaya proses daur ulang
              dan pengolahan sampah berikutnya bisa berjalan lebih lancar dan
              efektif.
            </p>
          </article>
          <article className="bg-white border border-[#2C6B3F] rounded-lg p-6 flex flex-col items-start gap-2">
            <figure
              className="rounded-full p-4 mb-4 flex items-center justify-center"
              style={{ background: '#2c6b3f' }}
            >
              <img
                src="/images/icons/Recycle-2.svg"
                alt="Recycle"
                className="w-6 h-6"
              />
            </figure>
            <h4 className="font-bold text-[#2C6B3F] text-xl mb-1">
              Bersihkan Sebelum Buang
            </h4>
            <p className="text-[#2C6B3F] text-sm md:text-base">
              Pastikan sampah plastik bebas dari sisa makanan atau kontaminan
              sebelum dibuang agar proses daur ulang menjadi lebih efektif dan
              hasilnya lebih berkualitas.
            </p>
          </article>
          <article className="bg-white border border-[#2C6B3F] rounded-lg p-6 flex flex-col items-start gap-2">
            <figure
              className="rounded-full p-4 mb-4 flex items-center justify-center"
              style={{ background: '#2c6b3f' }}
            >
              <img
                src="/images/icons/Leaf-2.svg"
                alt="Leaf"
                className="w-6 h-6"
              />
            </figure>
            <h4 className="font-bold text-[#2C6B3F] text-xl mb-1">
              Manfaatkan Kembali
            </h4>
            <p className="text-[#2C6B3F] text-sm md:text-base">
              Usahakan untuk menggunakan kembali barang atau sampah sebelum
              membuangnya agar limbah berkurang dan sumber daya yang ada dapat
              dimanfaatkan secara lebih optimal.
            </p>
          </article>
        </div>
      </section>
    </section>
  );
};

export default EducationView;
