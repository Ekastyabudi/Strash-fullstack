import React, { useState, useEffect, useRef } from 'react';
import * as tf from '@tensorflow/tfjs';
import axios from 'axios';
import { toast } from 'react-toastify';
import CameraView from './CameraView';
import ImageUpload from './ImageUpload';
import PredictionResults from './PredictionResults';
import { API_URL, handleApiError } from '../../config/api'; // Pastikan path ini benar
import Swal from 'sweetalert2';

const WASTE_CATEGORIES = {
  inorganic: 'Anorganik',
  organic: 'Organik',
};

const WasteClassifier = () => {
  const [model, setModel] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [capturedImageSrc, setCapturedImageSrc] = useState(null);
  const [mode, setMode] = useState('initial'); // 'initial' | 'camera' | 'result'

  const cameraRef = useRef(null);
  const fileUploadRef = useRef(null);
  const modelIsGraph = useRef(false); // track loaded model type

  // Efek untuk memuat model AI saat komponen dipasang
  useEffect(() => {
    console.log('WasteClassifier: Component mounted, loading model...');

    // Try to enable WebGL for better performance
    async function initBackend() {
      try {
        if (tf.getBackend() !== 'webgl') {
          console.log(
            'Trying to set backend to WebGL for better performance...'
          );
          await tf.setBackend('webgl');
          await tf.ready();
          console.log('Successfully set backend to:', tf.getBackend());
          // Set memory growth to true for better memory management
          if (tf.ENV.getBool('WEBGL_VERSION') === 2) {
            const gl =
              tf.ENV.getNumber('WEBGL_VERSION') === 2
                ? document.createElement('canvas').getContext('webgl2')
                : document.createElement('canvas').getContext('webgl');
            if (gl && gl.getExtension('EXT_color_buffer_float')) {
              console.log('Float32 textures supported');
            }
          }
        }
      } catch (err) {
        console.warn('Failed to set WebGL backend:', err);
        await tf.setBackend('cpu');
        await tf.ready();
      }
    }

    // Initialize backend and load model
    initBackend().then(() => loadModel());

    // Fungsi cleanup saat komponen dilepas
    return () => {
      console.log(
        'WasteClassifier: Component unmounting, disposing model and stopping camera...'
      );
      if (model) {
        model.dispose();
      }
      if (cameraRef.current?.stop) {
        cameraRef.current.stop(); // Pastikan kamera berhenti saat komponen dilepas
      }
    };
  }, []); // Dependensi kosong agar hanya berjalan sekali saat mount/unmount

  // Efek untuk memulai kamera saat komponen dipasang atau jika capturedImageSrc direset menjadi null
  useEffect(() => {
    if (mode === 'camera' && !capturedImageSrc && cameraRef.current) {
      console.log('WasteClassifier: Starting camera (mode === camera).');
      cameraRef.current.start();
    } else if (capturedImageSrc && cameraRef.current) {
      console.log('WasteClassifier: Captured image exists, stopping camera.');
      cameraRef.current.stop();
    }
  }, [capturedImageSrc, mode]); // Tambahkan mode sebagai dependency

  const loadModel = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Try to use WebGL backend for better performance
      try {
        await tf.setBackend('webgl');
        await tf.ready();
        console.log('Using WebGL backend for better performance');

        // Configure WebGL for better performance
        if (tf.ENV.getBool('WEBGL_VERSION') === 2) {
          const gl = document.createElement('canvas').getContext('webgl2');
          if (gl && gl.getExtension('EXT_color_buffer_float')) {
            console.log('WebGL2 and float32 textures supported');
            // Enable memory growth to prevent OOM errors
            tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD', 0);
            tf.env().set('WEBGL_FORCE_F16_TEXTURES', true);
          }
        }
      } catch (err) {
        console.warn('WebGL not available, falling back to CPU:', err);
        await tf.setBackend('cpu');
      }
      console.log('TensorFlow.js ready using backend:', tf.getBackend());

      // Try loading the model with fetch first to check if file exists
      const response = await fetch('/model_tfjs/model.json');
      if (!response.ok) {
        throw new Error(`Cannot fetch model.json: ${response.status}`);
      }
      const modelConfig = await response.json();
      console.log('Model config loaded:', {
        format: modelConfig.format,
        generatedBy: modelConfig.generatedBy,
        convertedBy: modelConfig.convertedBy,
        hasSignature: !!modelConfig.signature,
        hasModelTopology: !!modelConfig.modelTopology,
      });

      // Validate model structure before loading
      if (!modelConfig.modelTopology) {
        throw new Error('Invalid model: missing modelTopology');
      }

      // Decide loader based on model format
      let loadedModel = null;
      if (modelConfig.format && modelConfig.format.includes('layers')) {
        console.log(
          'Detected layers-model format. Loading with loadLayersModel...'
        );
        loadedModel = await tf.loadLayersModel('/model_tfjs/model.json');
        modelIsGraph.current = false;
      } else {
        console.log(
          'Assuming graph-model format. Loading with loadGraphModel...'
        );
        loadedModel = await tf.loadGraphModel('/model_tfjs/model.json');
        modelIsGraph.current = true;
      }
      console.log('Model loaded successfully');
      console.log('Model inputs:', loadedModel.inputs);
      console.log('Model outputs:', loadedModel.outputs);

      setModel(loadedModel);
      toast.success('Model AI berhasil dimuat!', { autoClose: 1500 });
      console.log('Model AI loaded successfully.');
    } catch (err) {
      console.error('Error loading model:', err);
      console.error('Error details:', {
        message: err.message,
        stack: err.stack,
        name: err.name,
      });

      // More specific error handling
      let errorMessage = 'Gagal memuat model. ';
      if (err.message.includes('producer')) {
        errorMessage +=
          'Format model tidak kompatibel dengan TensorFlow.js versi ini. ';
      } else if (err.message.includes('fetch')) {
        errorMessage +=
          'Model tidak ditemukan. Pastikan file model ada di /public/model_tfjs/. ';
      } else {
        errorMessage += err.message;
      }

      setError(errorMessage);
      toast.error('Gagal memuat model AI.');
    } finally {
      setIsLoading(false);
    }
  };

  const translateCategory = className => {
    return WASTE_CATEGORIES[className] || className;
  };

  // Create a memoized preprocessing function with cache
  const preprocessImage = (() => {
    const cache = new Map();

    return async imageElement => {
      const key = imageElement.src;

      // Return cached tensor if available
      if (cache.has(key)) {
        return cache.get(key);
      }

      // Process new image using tf.tidy for automatic memory management
      const tensor = tf.tidy(() => {
        // Convert to tensor and optimize preprocessing
        const img = tf.browser.fromPixels(imageElement);

        // Use bilinear resize for better performance
        const resized = tf.image.resizeBilinear(img, [224, 224]);

        // Normalize and add batch dimension in one go
        const normalized = resized.toFloat().div(255.0).expandDims(0);

        // Mark tensor for keeping to prevent disposal
        return tf.keep(normalized);
      });

      // Store in cache
      cache.set(key, tensor);

      // Clear old cache entries if cache gets too large
      if (cache.size > 10) {
        const oldestKey = cache.keys().next().value;
        const oldTensor = cache.get(oldestKey);
        oldTensor.dispose();
        cache.delete(oldestKey);
      }

      return tensor;
    };
  })();

  const saveClassification = async (classification, confidence) => {
    try {
      const userId = localStorage.getItem('userId');
      const token = localStorage.getItem('token');

      if (!userId || !token) {
        console.log('User belum login, hasil klasifikasi tidak disimpan');
        return;
      }

      const response = await axios.post(
        `${API_URL}/scans`,
        {
          userId,
          classification,
          confidence,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data && response.data.pointsAdded) {
        toast.success(
          `Anda mendapatkan ${response.data.pointsAdded} poin! 🎉`,
          {
            position: 'top-right',
            autoClose: 3000,
            hideProgressBar: false,
            closeOnClick: true,
            pauseOnHover: true,
            draggable: true,
            theme: 'colored',
          }
        );
      }
    } catch (err) {
      console.error('Gagal menyimpan hasil klasifikasi:', err);
    }
  };

  const classifyImage = async imageElement => {
    try {
      setIsLoading(true);
      setError(null);
      setPredictions([]);
      setCapturedImageSrc(imageElement.src);

      if (!model) {
        throw new Error(
          'Model AI belum dimuat. Mohon tunggu atau refresh halaman.'
        );
      }

      console.log('Starting image preprocessing...');
      const totalStartTime = performance.now();
      let t0 = performance.now();

      const preprocessedImage = await preprocessImage(imageElement);
      let t1 = performance.now();
      console.log(`Preprocessing done in ${(t1 - t0).toFixed(2)}ms`);

      console.log('Running prediction... This may take a few seconds...');
      t0 = performance.now();

      // Warm up the model with a zero tensor if not done yet
      if (!model.isWarmedUp) {
        console.log('Warming up model...');
        const warmupTensor = tf.zeros([1, 224, 224, 3]);
        await model.predict(warmupTensor).dispose();
        warmupTensor.dispose();
        model.isWarmedUp = true;
        console.log('Model warm-up complete');
      }

      // Use execute() for better performance since model has no control flow
      let rawOutput = null;
      if (modelIsGraph.current) {
        try {
          // Try execute() first as it's faster
          rawOutput = model.execute(preprocessedImage);
        } catch (e) {
          console.log('Fallback to executeAsync() due to:', e.message);
          rawOutput = await model.executeAsync(preprocessedImage);
        }
      } else {
        // LayersModel.predict can return a Tensor or an Array of Tensors
        rawOutput = model.predict(preprocessedImage);
      }

      t1 = performance.now();
      console.log(`Prediction completed in ${(t1 - t0).toFixed(2)}ms`);

      // Normalize rawOutput to a single Tensor containing predicted scores
      let predictionsTensor = rawOutput;
      if (Array.isArray(rawOutput)) {
        predictionsTensor = rawOutput[0];
      }

      const t2 = performance.now();
      const predictionData = await predictionsTensor.data();
      const shape = predictionsTensor.shape;
      const t3 = performance.now();

      console.log(`Data extraction took ${(t3 - t2).toFixed(2)}ms`);
      console.log(
        'Prediction shape:',
        shape,
        'Data:',
        Array.from(predictionData)
      );
      console.log(
        `Total inference time: ${(performance.now() - totalStartTime).toFixed(2)}ms`
      );

      // Dispose tensors safely
      try {
        if (Array.isArray(rawOutput)) {
          rawOutput.forEach(t => {
            try {
              t.dispose();
            } catch (e) {}
          });
        } else if (predictionsTensor && predictionsTensor.dispose) {
          predictionsTensor.dispose();
        }
      } catch (e) {
        console.warn('Error disposing prediction tensors:', e);
      }
      try {
        preprocessedImage.dispose();
      } catch (e) {}

      // Handle binary classification (2 classes: organic/inorganic)
      let results;

      // Handle GraphModel sigmoid output (shape [1,1] or [batch,1])
      if (
        (shape.length === 2 && shape[1] === 1) ||
        (shape.length === 1 && shape[0] === 1)
      ) {
        // Single sigmoid output: closer to 1 means Organik, closer to 0 means Anorganik
        const rawProb = predictionData[0];
        // Clip probability to avoid exactly 1.0 or 0.0
        const organicProb = Math.min(Math.max(rawProb, 0.001), 0.999);
        const inorganicProb = 1 - organicProb;

        results = [
          { className: 'Organik', probability: organicProb },
          { className: 'Anorganik', probability: inorganicProb },
        ].sort((a, b) => b.probability - a.probability);

        console.log(
          'Binary classification (sigmoid):',
          `Organik: ${(organicProb * 100).toFixed(1)}%, `,
          `Anorganik: ${(inorganicProb * 100).toFixed(1)}%`
        );
      } else if (shape.length === 2 && shape[1] === 2) {
        // Two outputs (softmax): [prob_inorganic, prob_organic]
        // Clip probabilities to avoid 100%
        const organicProb = Math.min(predictionData[1], 0.999);
        const inorganicProb = Math.min(predictionData[0], 0.999);

        results = [
          { className: 'Anorganik', probability: inorganicProb },
          { className: 'Organik', probability: organicProb },
        ].sort((a, b) => b.probability - a.probability);

        console.log(
          'Binary classification (softmax):',
          `Organik: ${(organicProb * 100).toFixed(1)}%, `,
          `Anorganik: ${(inorganicProb * 100).toFixed(1)}%`
        );
      } else if (shape.length === 1 && shape[0] === 2) {
        // One dimensional array with 2 values (softmax)
        const organicProb = Math.min(predictionData[1], 0.999);
        const inorganicProb = Math.min(predictionData[0], 0.999);

        results = [
          { className: 'Anorganik', probability: inorganicProb },
          { className: 'Organik', probability: organicProb },
        ].sort((a, b) => b.probability - a.probability);

        console.log(
          'Binary classification (1D softmax):',
          `Organik: ${(organicProb * 100).toFixed(1)}%, `,
          `Anorganik: ${(inorganicProb * 100).toFixed(1)}%`
        );
      } else {
        console.warn('Unexpected output shape:', shape);
        // Fallback: assume binary sigmoid output
        const rawProb = predictionData[0];
        const organicProb = Math.min(Math.max(rawProb, 0.001), 0.999);
        results = [
          { className: 'Anorganik', probability: 1 - organicProb },
          { className: 'Organik', probability: organicProb },
        ].sort((a, b) => b.probability - a.probability);
      }

      setPredictions(results);
      setMode('result');
    } catch (err) {
      console.error('Classification error:', err);
      setError(
        err.message || 'Terjadi kesalahan saat mengklasifikasikan gambar.'
      );
      toast.error('Gagal mengklasifikasikan sampah. Coba lagi.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCamera = () => {
    if (cameraRef.current) {
      console.log('WasteClassifier: Triggering camera open.');
      cameraRef.current.start();
      setCapturedImageSrc(null); // Reset gambar sebelumnya
      setPredictions([]);
      setMode('camera');
    } else {
      setError(
        'Izin tidak diberikan atau ada kesalahan dalam mengakses kamera.'
      );
      toast.error(
        'Izin tidak diberikan atau ada kesalahan dalam mengakses kamera.'
      );
    }
  };

  const handleGalleryClick = () => {
    if (fileUploadRef.current) {
      console.log('WasteClassifier: Triggering file select from gallery.');
      fileUploadRef.current.triggerFileSelect();
      // Hentikan kamera jika aktif saat membuka galeri
      if (cameraRef.current) {
        console.log('WasteClassifier: Stopping camera for gallery upload.');
        cameraRef.current.stop();
      }
      setCapturedImageSrc(null); // Hapus gambar yang ditampilkan saat membuka galeri
      setPredictions([]); // Hapus prediksi sebelumnya
      setMode('initial');
    }
  };

  const handleScanClick = () => {
    if (cameraRef.current) {
      console.log('WasteClassifier: Triggering camera capture.');
      cameraRef.current.capture();
    } else {
      setError('Kamera tidak aktif atau tidak tersedia untuk memindai.');
      toast.error('Kamera tidak aktif. Harap buka kamera terlebih dahulu.');
    }
  };

  const handleSaveResult = async () => {
    if (predictions.length === 0) {
      toast.warn('Tidak ada hasil klasifikasi untuk disimpan.');
      return;
    }

    try {
      const topResult = predictions[0];
      await saveClassification(topResult.className, topResult.probability);
      toast.success('Hasil klasifikasi berhasil disimpan.');
      handleRefresh();
    } catch (err) {
      console.error('Gagal menyimpan hasil:', err);
      const message = err.response
        ? handleApiError(err)
        : err.message || 'Terjadi kesalahan saat menyimpan hasil klasifikasi.';
      setError(message);
      toast.error(message);
    }
  };

  const handleRefresh = () => {
    setCapturedImageSrc(null);
    setPredictions([]);
    setError(null);
    setIsLoading(false);
    setMode('initial'); // Kembali ke mode awal, tanpa kamera aktif
    if (cameraRef.current) {
      cameraRef.current.stop(); // Pastikan kamera dimatikan
    }
  };

  const handleFlashToggle = () => {
    toast.info(
      'Fitur flash belum tersedia atau tidak didukung di browser ini.'
    );
  };

  const handleInfoButton = () => {
    Swal.fire({
      title: 'Mohon tunggu sejenak',
      text: "Model berjalan di perangkat Anda. Harap tunggu, dan pilih 'Wait' jika halaman tidak responsif.",
      icon: 'info',
      confirmButtonText: 'Oke',
      confirmButtonColor: '#2C6B3F',
    });
  };

  return (
    <div className="container min-h-screen bg-white text-[#2C6B3F] font-nunito flex flex-col">
      <h1 className="text-3xl md:text-5xl font-black mb-4 text-primary text-center">
        Scan Sampah
      </h1>
      <p className="text-primary text-lg font-medium mb-8 text-center">
        Arahkan kamera ke sampah untuk mendapatkan informasi jenis sampah dan
        cara penanganannya
      </p>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 flex-grow">
        {/* div camera & tips */}
        <div className="flex-1 basis-1/2 flex flex-col items-center gap-4">
          {/* div Camera view */}
          <div className="w-full relative flex-grow min-h-[300px] lg:min-h-[400px]">
            {capturedImageSrc ? (
              <div className="relative h-full bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden">
                <img
                  src={capturedImageSrc}
                  alt="Gambar Hasil Pindai"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <CameraView ref={cameraRef} onCapture={classifyImage} />
            )}
            <button
              onClick={handleInfoButton}
              className="absolute top-4 left-4 w-8 h-8 rounded-full z-10 flex items-center justify-center bg-primary shadow"
            >
              <img
                src="/images/icons/Info.svg"
                alt="Info Icon"
                className="w-7 h-7"
              />
            </button>
          </div>
          {/* div camera action button */}
          <div
            className={`w-full gap-4 ${mode === 'result' ? 'flex justify-center' : 'grid grid-cols-3'}`}
          >
            {mode === 'initial' && (
              <>
                <button
                  onClick={handleFlashToggle}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#2C6B3F] text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700"
                >
                  <img
                    src="/images/icons/Flash.svg"
                    alt="Flash Icon"
                    className="w-5 h-5"
                  />
                  Flash
                </button>
                <button
                  onClick={handleOpenCamera}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#2C6B3F] text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700"
                >
                  Buka Kamera
                </button>
                <button
                  onClick={handleGalleryClick}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#2C6B3F] text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700"
                >
                  <img
                    src="/images/icons/Gallery.svg"
                    alt="Gallery Icon"
                    className="w-5 h-5"
                  />
                  Galeri
                </button>
              </>
            )}
            {mode === 'camera' && (
              <>
                <>
                  <button
                    onClick={handleFlashToggle}
                    className="flex-1 flex items-center justify-center gap-2 bg-[#2C6B3F] text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700"
                  >
                    <img
                      src="/images/icons/Flash.svg"
                      alt="Flash Icon"
                      className="w-5 h-5"
                    />
                    Flash
                  </button>
                  <button
                    onClick={handleScanClick}
                    className="flex-1 flex items-center justify-center gap-2 bg-[#2C6B3F] text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700"
                  >
                    Scan Sampah
                  </button>
                  <button
                    onClick={handleGalleryClick}
                    className="flex-1 flex items-center justify-center gap-2 bg-[#2C6B3F] text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700"
                  >
                    <img
                      src="/images/icons/Gallery.svg"
                      alt="Gallery Icon"
                      className="w-5 h-5"
                    />
                    Galeri
                  </button>
                </>
              </>
            )}
            {mode === 'result' && (
              <>
                <button
                  onClick={handleRefresh}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#2C6B3F] text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                  >
                    <path
                      fill="#fff"
                      d="M20 5h-3l-2-2H9L7 5H4c-1.1 0-2 .9-2 2v12a2 2 0 0 0 2 2h16c1.11 0 2-.89 2-2V7a2 2 0 0 0-2-2M5 12h2.1A4.997 4.997 0 0 1 13 8.1c.76.15 1.43.49 2 .9l-1.44 1.45c-.45-.28-.98-.45-1.56-.45c-1.26 0-2.4.8-2.82 2H11l-3 3zm11.91 2c-.55 2.71-3.19 4.45-5.91 3.9a5.4 5.4 0 0 1-2-.9l1.44-1.45c.46.28.99.45 1.56.45c1.27 0 2.41-.8 2.83-2H13l3-3l3 3z"
                    />
                  </svg>
                  Ulangi Scan
                </button>
                <button
                  onClick={handleSaveResult}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#2C6B3F] text-white font-semibold py-3 px-4 rounded-lg hover:bg-green-700"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                  >
                    <path
                      fill="#fff"
                      d="M5 21h14a2 2 0 0 0 2-2V8a1 1 0 0 0-.29-.71l-4-4A1 1 0 0 0 16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2m10-2H9v-5h6zM13 7h-2V5h2zM5 5h2v4h8V5h.59L19 8.41V19h-2v-5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v5H5z"
                    />
                  </svg>
                  Simpan Hasil
                </button>
              </>
            )}
          </div>
          {/* div tips */}
          <div className="bg-[#E8F5E9] text-green-800 p-4 rounded-xl w-full mt-4">
            <h3 className="font-semibold text-lg mb-2">Tips Pemindaian:</h3>
            <ul className="list-none space-y-2">
              <li className="flex items-center text-sm text-[#2C6B3F]">
                <img
                  src="/images/icons/Tips.svg"
                  alt="Check Icon"
                  className="w-4 h-4 mr-2"
                />
                Pastikan sampah berada dalam kotak pemindaian
              </li>
              <li className="flex items-center text-sm text-[#2C6B3F]">
                <img
                  src="/images/icons/Tips.svg"
                  alt="Check Icon"
                  className="w-4 h-4 mr-2"
                />
                Hindari cahaya yang terlalu terang atau terlalu gelap
              </li>
              <li className="flex items-center text-sm text-[#2C6B3F]">
                <img
                  src="/images/icons/Tips.svg"
                  alt="Check Icon"
                  className="w-4 h-4 mr-2"
                />
                Tahan kamera dengan stabil selama pemindaian
              </li>
            </ul>
          </div>
        </div>

        <div className="flex-1 basis-1/2 flex flex-col bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl md:text-2xl font-bold mb-4 text-primary">
            Hasil Pemindaian
          </h2>
          <div className="flex-grow">
            <PredictionResults
              predictions={predictions}
              imageUrl={capturedImageSrc}
            />
          </div>
        </div>
      </div>

      <ImageUpload ref={fileUploadRef} onUpload={classifyImage} />

      {isLoading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-xl flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2C6B3F] mb-4"></div>
            <p className="text-lg text-[#2C6B3F] font-semibold">
              Memindai sampah...
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default WasteClassifier;
