import React from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';

const PredictionResults = ({ predictions, imageUrl }) => {
  const navigate = useNavigate();

  // Fungsi untuk mendapatkan data detail berdasarkan jenis sampah
  const getWasteDetails = (className) => {
    switch (className) {
      case 'Organik':
        return {
          recommendation: 'Komposkan di rumah atau buang di tempat sampah organik. Sampah organik dapat diolah menjadi kompos untuk pupuk alami.',
          environmentalImpact: 'Sampah organik yang membusuk di TPA menghasilkan gas metana, gas rumah kaca yang kuat. Pengomposan mengurangi emisi ini dan mengembalikan nutrisi ke tanah.',
          sortingMethod: 'Pisahkan sisa makanan, daun, ranting, dan bahan organik lainnya. Hindari bahan anorganik seperti plastik atau kertas yang dilapisi plastik.',
          tpaLocation: {
            name: 'Pusat Pengomposan Hijau Mandiri',
            address: 'Jl. Agrikultura No. 10',
            distance: '4.5 km dari lokasi Anda',
          },
          pointsEarned: 5,
        };
      case 'Anorganik':
        return {
          recommendation: 'Daur ulang atau buang di tempat sampah anorganik. Pisahkan jenis sampah anorganik seperti plastik, kaca, logam, dan kertas untuk didaur ulang.',
          environmentalImpact: 'Sampah anorganik membutuhkan waktu yang sangat lama untuk terurai (bisa mencapai ratusan tahun). Daur ulang sangat penting untuk mengurangi polusi dan menghemat sumber daya alam.',
          sortingMethod: 'Pisahkan bahan plastik, kaca, logam, dan kertas. Pastikan bersih dari sisa makanan dan kering sebelum dibuang atau didaur ulang.',
          tpaLocation: {
            name: 'Bank Sampah Berseri',
            address: 'Jl. Raya Pembuangan No. 123',
            distance: '2.5 km dari lokasi Anda',
          },
          pointsEarned: 5,
        };
      default:
        return {
          recommendation: 'Lakukan pemilahan dengan benar sesuai kategori sampah untuk mendukung program daur ulang dan pengolahan sampah yang baik.',
          environmentalImpact: 'Pemilahan sampah yang tepat sangat penting untuk lingkungan. Setiap jenis sampah memiliki dampak dan penanganan yang berbeda.',
          sortingMethod: 'Ikuti panduan pemilahan 3R (Reduce, Reuse, Recycle) dan buang sampah sesuai kategori yang sesuai.',
          tpaLocation: {
            name: 'TPA Umum Maju Bersama',
            address: 'Jl. Lingkungan Hijau No. 10',
            distance: '5.0 km dari lokasi Anda',
          },
          pointsEarned: 5,
        };
    }
  };

  if (!predictions || predictions.length === 0) {
    return (
      <div className="relative w-full h-full  rounded-lg flex items-center justify-center">
        <div className="flex flex-col items-center justify-center text-gray-400">
          <img
              src="/images/icons/Camera.svg"
              alt="Camera Icon"
              className="w-16 h-16 mb-4 opacity-50"
            />
          <p className="text-sm font-semibold">Belum ada hasil pemindaian</p>
          <p className="text-xs text-gray-600 mt-1">Tekan tombol "Scan Sampah" untuk mulai memindai</p>
        </div>
      </div>
    );
  }

  const topPrediction = predictions[0]; // Asumsi selalu ada prediksi teratas
  const details = getWasteDetails(topPrediction.className);

  return (
    <div className="flex flex-col gap-4 h-full text-[#2C6B3F]"> {/* Parent div for sections */}
      {/* Hasil Pemindaian Section */}
      <div className="bg-[#E8F5E9] rounded-lg p-4 shadow-sm">
        <h3 className="text-xl font-semibold mb-3 ">Hasil Pemindaian</h3>
        <div className="grid grid-cols-2 gap-y-2 ">
          <span className="font-medium">Jenis Sampah:</span>
          <span className="font-semibold text-right">{topPrediction.className}</span>

          <span className="font-medium col-span-2 mt-2">Rincian Akurasi:</span>
          {predictions.map((pred, index) => (
            <React.Fragment key={index}>
              <span className="font-medium text-sm pl-2">{pred.className}</span>
              <div className="flex items-center justify-end gap-2">
                <span className="font-semibold text-sm">
                  {(pred.probability * 100).toFixed(1)}%
                </span>
                <div className="w-20 bg-white rounded-full h-2">
                  <div
                    className="bg-[#2C6B3F] h-2 rounded-full transition-all duration-500"
                    style={{ width: `${pred.probability * 100}%` }}
                  ></div>
                </div>
              </div>
            </React.Fragment>
          ))}

          <span className="font-medium mt-2">Poin:</span>
          <span className="font-semibold text-right text-[#2C6B3F] mt-2">+{details.pointsEarned}</span>

        </div>
          <hr className='my-3'/>
        <h3 className="text-xl font-semibold mb-3">Rekomendasi:</h3>
        <p>
          {details.recommendation}
        </p>
      </div>

      {/* Dampak Lingkungan Section */}
      <div className="bg-[#E8F5E9] rounded-lg p-4 shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-3 ">Dampak Lingkungan</h3>
        <p>
          {details.environmentalImpact}
        </p>
      </div>

      {/* Cara Pemilahan Section */}
      <div className="bg-[#E8F5E9] rounded-lg p-4 shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-3">Cara Pemilahan</h3>
        <p className="mb-4">
          {details.sortingMethod}
        </p>
        <button
          className="bg-[#2C6B3F] mt-2 text-white text-sm font-semibold py-2 px-4 rounded-lg w-full hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition"
          onClick={() => navigate('/education')}
        >
          Lihat Selengkapnya
        </button>
      </div>

      {/* Lokasi TPA Terdekat Section */}
      <div className="bg-[#E8F5E9] rounded-lg p-4 shadow-sm border border-gray-200">
        <h3 className="text-xl font-semibold mb-3 ">Lokasi TPA Terdekat:</h3>
        <div className="flex justify-between items-center ">
          <div>
            <p className="font-semibold">{details.tpaLocation.name}</p>
            <p className="text-sm">{details.tpaLocation.address}</p>
            <p className="text-sm ">{details.tpaLocation.distance}</p>
          </div>
          <button
            className="bg-[#2C6B3F] text-white text-sm font-semibold flex items-center justify-center self-end gap-1 px-4 py-2 rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition"
            onClick={() => Swal.fire({
              icon: 'info',
              title: 'Fitur Segera Hadir!',
              text: 'Fitur lokasi TPA terdekat sedang dalam pengembangan. Mohon tunggu update selanjutnya.',
              confirmButtonColor: '#2C6B3F',
            })}
          >
            Arah{" "}
            <img
              src="/images/icons/Route-2.svg"
              alt="Route Icon"
              className="w-4 h-4"
            />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PredictionResults;