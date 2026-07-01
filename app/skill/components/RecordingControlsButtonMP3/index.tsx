'use client'

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Circle, Mic, MicOff, Play, Pause, HelpCircle, Download, ChevronUp } from 'lucide-react';
import lamejs from '@breezystack/lamejs';

interface RecordingControlsButtonMP3Props {
  downloadFileName?: string;
  className?: string;
  showHelp?: boolean;
}

const RecordingControlsButtonMP3: React.FC<RecordingControlsButtonMP3Props> = ({
  downloadFileName = 'GEUWAT-recording.mp3',
  className = '',
  showHelp = true
}) => {
  const [showControlDeck, setShowControlDeck] = useState(false);
  const [showHelpPopup, setShowHelpPopup] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState<string | null>(null);
  const [isPlayingRecording, setIsPlayingRecording] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const mounted = typeof document !== 'undefined';

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.stream) {
        mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Fungsi untuk konversi WAV ke MP3 menggunakan lamejs
  const convertToMp3 = async (wavBlob: Blob): Promise<Blob> => {
    setIsEncoding(true);
    try {
      // Baca WAV blob sebagai ArrayBuffer
      const arrayBuffer = await wavBlob.arrayBuffer();
      
      // Buat AudioContext untuk decode audio
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = audioContext;
      
      // Decode audio data
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // Ambil channel data
      const channels = audioBuffer.numberOfChannels;
      const sampleRate = audioBuffer.sampleRate;
      const samples = audioBuffer.getChannelData(0); // Mono atau channel pertama
      
      // Konversi Float32Array ke Int16Array (PCM 16-bit)
      const pcmData = new Int16Array(samples.length);
      for (let i = 0; i < samples.length; i++) {
        const s = Math.max(-1, Math.min(1, samples[i]));
        pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
      }
      
      // Setup MP3 encoder
      const mp3encoder = new lamejs.Mp3Encoder(1, sampleRate, 128); // mono, sample rate, bitrate 128kbps
      const mp3Data: Uint8Array[] = [];
      
      // Encode dalam chunks
      const sampleBlockSize = 1152;
      for (let i = 0; i < pcmData.length; i += sampleBlockSize) {
        const sampleChunk = pcmData.subarray(i, i + sampleBlockSize);
        const mp3buf = mp3encoder.encodeBuffer(sampleChunk);
        if (mp3buf.length > 0) {
          mp3Data.push(mp3buf);
        }
      }
      
      // Flush remaining data
      const mp3buf = mp3encoder.flush();
      if (mp3buf.length > 0) {
        mp3Data.push(mp3buf);
      }
      
      // Gabungkan semua chunks menjadi single blob dengan MIME type yang benar
      const mp3Blob = new Blob(mp3Data as BlobPart[], { type: 'audio/mpeg' });
      
      setIsEncoding(false);
      return mp3Blob;
    } catch (error) {
      console.error('Error converting to MP3:', error);
      setIsEncoding(false);
      setErrorMessage('Gagal convert ke MP3. Menggunakan format asli.');
      return wavBlob; // Fallback ke WAV jika gagal
    }
  };

  const handleStartRecording = async () => {
    try {
      setErrorMessage(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setErrorMessage('Microphone not supported on this device/browser.');
        return;
      }
      if (typeof window !== 'undefined' && !window.isSecureContext) {
        setErrorMessage('Mic permission requires HTTPS or localhost.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
        }
        setIsPlayingRecording(false);
        
        // Proses konversi ke MP3
        const wavBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        const mp3Blob = await convertToMp3(wavBlob);
        
        setRecordedAudio((prev) => {
          if (prev) {
            URL.revokeObjectURL(prev);
          }
          return URL.createObjectURL(mp3Blob);
        });
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Error accessing microphone:', error);
      setErrorMessage('Microphone permission denied or unavailable.');
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
    }
  };

  const handlePlayRecording = () => {
    if (!recordedAudio) return;

    if (!audioRef.current || audioRef.current.src !== recordedAudio) {
      const audio = new Audio(recordedAudio);
      audio.onended = () => setIsPlayingRecording(false);
      audio.onpause = () => setIsPlayingRecording(false);
      audioRef.current = audio;
    }

    if (isPlayingRecording) {
      audioRef.current.pause();
      setIsPlayingRecording(false);
      return;
    }

    const playPromise = audioRef.current.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise
        .then(() => setIsPlayingRecording(true))
        .catch(() => {
          setIsPlayingRecording(false);
          setErrorMessage('Playback gagal. Coba rekam ulang.');
        });
    } else {
      setIsPlayingRecording(true);
    }
  };

  const handleDownload = () => {
    if (recordedAudio) {
      const a = document.createElement('a');
      a.href = recordedAudio;
      a.download = downloadFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const ui = (
    <>
      {!showControlDeck && (
        <button
          onClick={() => setShowControlDeck(true)}
          data-tour="recording-open-panel"
          className={`fixed bottom-[calc(env(safe-area-inset-bottom,0px)+104px)] md:bottom-6 right-6 z-[85] w-12 h-12 md:w-14 md:h-14 bg-cyber-cyan/90 backdrop-blur-sm border-2 border-cyber-cyan rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(190,41,236,0.4)] hover:bg-cyber-cyan hover:shadow-[0_0_40px_rgba(190,41,236,0.6)] transition-all duration-300 group ${className}`}
          title="Open Recording Controls"
        >
          <Circle className="text-white group-hover:scale-110 transition-transform" size={24} />
        </button>
      )}

      {showControlDeck && (
        <div className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+104px)] md:bottom-10 left-1/2 transform -translate-x-1/2 z-[86] w-full max-w-lg px-3">
          <div className="relative bg-white/95 backdrop-blur-xl border border-cyber-cyan/40 rounded-2xl p-3 md:p-4 shadow-[0_0_50px_rgba(190,41,236,0.2)] overflow-hidden">
            <button
              onClick={() => setShowControlDeck(false)}
              data-tour="recording-close-panel"
              className="absolute top-2 right-2 z-10 w-8 h-8 bg-cyber-pink/20 border border-cyber-pink/50 rounded-full flex items-center justify-center hover:bg-cyber-pink/30 transition-colors"
              title="Close Control Panel"
            >
              <ChevronUp className="text-cyber-pink rotate-180" size={16} />
            </button>

            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-20 md:w-32 h-1 bg-gradient-to-r from-transparent via-cyber-cyan/50 to-transparent"></div>

            <div className="flex items-center justify-between gap-3 md:gap-6 overflow-x-auto scrollbar-hide">
              <div className="flex flex-col items-center gap-2 flex-shrink-0">
                <button
                  onClick={isRecording ? handleStopRecording : handleStartRecording}
                  data-tour="recording-mic-toggle"
                  disabled={isEncoding}
                  className={`relative w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-full border-2 transition-all duration-300 group ${
                    isRecording 
                      ? 'border-red-500 bg-red-500/20 shadow-[0_0_25px_rgba(239,68,68,0.6)] animate-pulse' 
                      : 'border-cyber-cyan bg-cyber-cyan/5 hover:bg-cyber-cyan/10 hover:shadow-[0_0_20px_rgba(190,41,236,0.3)]'
                  } ${isEncoding ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isRecording ? (
                    <MicOff size={20} className="text-red-500 fill-current md:w-6 md:h-6" />
                  ) : (
                    <Mic size={24} className="text-cyber-cyan group-hover:scale-110 transition-transform md:w-7 md:h-7" />
                  )}

                  {isRecording && (
                    <div className="absolute inset-[-4px] border border-red-500/30 rounded-full border-t-red-500 animate-spin"></div>
                  )}
                </button>
                <span className={`text-[8px] md:text-[10px] font-mono font-bold tracking-widest ${isRecording ? 'text-red-500' : isEncoding ? 'text-yellow-500' : 'text-cyber-cyan/70'}`}>
                  {isRecording ? 'REC_ON' : isEncoding ? 'ENCODING' : 'INIT_REC'}
                </span>
              </div>

              <div className="w-px h-10 md:h-12 bg-white/10 flex-shrink-0"></div>

              <div className="flex items-center gap-2 md:gap-3 flex-1 justify-center">
                <button 
                  onClick={handlePlayRecording}
                  disabled={!recordedAudio || isRecording || isEncoding}
                  data-tour="recording-play"
                  className="w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-xl border bg-cyber-slate/50 backdrop-blur-sm transition-all duration-300 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:border-white disabled:text-white disabled:shadow-none disabled:bg-transparent border-cyber-cyan/30 text-cyber-cyan hover:bg-cyber-cyan/10 hover:border-cyber-cyan hover:shadow-[0_0_15px_rgba(190,41,236,0.2)]"
                >
                  {isPlayingRecording ? (
                    <Pause size={18} className="md:w-5 md:h-5" />
                  ) : (
                    <Play size={18} className="ml-0.5 md:w-5 md:h-5" />
                  )}
                </button>

                {showHelp && (
                  <button 
                    onClick={() => setShowHelpPopup(true)}
                    data-tour="recording-help-open"
                    className="w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-xl border bg-cyber-slate/50 backdrop-blur-sm transition-all duration-300 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:border-white disabled:text-white disabled:shadow-none disabled:bg-transparent border-cyber-pink/30 text-cyber-pink hover:bg-cyber-pink/10 hover:border-cyber-pink hover:shadow-[0_0_15px_rgba(255,0,255,0.2)]"
                  >
                    <HelpCircle size={18} className="md:w-5 md:h-5" />
                  </button>
                )}

                <button 
                  onClick={handleDownload}
                  disabled={!recordedAudio || isEncoding}
                  data-tour="recording-download"
                  className="w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-xl border bg-cyber-slate/50 backdrop-blur-sm transition-all duration-300 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:border-white disabled:text-white disabled:shadow-none disabled:bg-transparent border-cyber-pink/30 text-cyber-pink hover:bg-cyber-pink/10 hover:border-cyber-pink hover:shadow-[0_0_15px_rgba(255,0,255,0.2)]"
                >
                  <Download size={16} className="md:w-5 md:h-5" />
                </button>

                <button 
                  onClick={() => {
                    if (audioRef.current) {
                      audioRef.current.pause();
                      audioRef.current = null;
                    }
                    setIsPlayingRecording(false);
                    setRecordedAudio((prev) => {
                      if (prev) {
                        URL.revokeObjectURL(prev);
                      }
                      return null;
                    });
                  }}
                  disabled={!recordedAudio || isEncoding}
                  className="w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-xl border bg-cyber-slate/50 backdrop-blur-sm transition-all duration-300 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:border-white disabled:text-white disabled:shadow-none disabled:bg-transparent border-cyber-pink/30 text-cyber-pink hover:bg-cyber-pink/10 hover:border-cyber-pink hover:shadow-[0_0_15px_rgba(255,0,255,0.2)]"
                >
                  <span className="text-[8px] md:text-[9px] font-mono font-bold tracking-wider opacity-70 disabled:text-white">RESET</span>
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="mt-3 text-center text-[10px] md:text-xs text-red-400">
                {errorMessage}
              </div>
            )}
            
            {isEncoding && (
              <div className="mt-3 text-center text-[10px] md:text-xs text-yellow-400 flex items-center justify-center gap-2">
                <div className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse"></div>
                <span>Converting to MP3...</span>
              </div>
            )}
          </div>
        </div>
      )}

      {showHelp && showHelpPopup && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <div 
            className="absolute inset-0 bg-white/60 backdrop-blur-sm"
            onClick={() => setShowHelpPopup(false)}
          />
          
          <div
            data-tour="recording-help-popup"
            className="relative bg-white border border-cyber-cyan/40 rounded-2xl p-4 sm:p-6 max-w-[90vw] sm:max-w-md max-h-[80vh] overflow-y-auto w-full shadow-[0_0_50px_rgba(190,41,236,0.3)] mx-4 sm:mx-auto text-sm sm:text-[15px] leading-6 sm:leading-7"
          >
            <button
              onClick={() => setShowHelpPopup(false)}
              data-tour="recording-help-close"
              className="absolute top-4 right-4 text-white hover:text-white hover:bg-red-500/20 p-2 rounded-lg transition-all duration-200"
              title="Tutup popup"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <div className="flex items-center mb-4">
              <HelpCircle className="text-cyber-pink mr-3" size={24} />
              <h3 className="text-xl font-bold text-white">Instruksi Perekaman MP3</h3>
            </div>
            
            <div className="space-y-3 text-white">
              <div className="flex items-start gap-3">
                <span className="text-cyber-cyan font-bold w-5 text-right">1.</span>
                <p className="flex-1">Klik tombol <span className="text-cyber-pink font-semibold">REC_ON</span> untuk memulai perekaman</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-cyber-cyan font-bold w-5 text-right">2.</span>
                <p className="flex-1">Bicara dengan jelas ke mikrofon dari Mission yang ada di Practice Section di halaman.</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-cyber-cyan font-bold w-5 text-right">3.</span>
                <p className="flex-1">Klik tombol <span className="text-red-400 font-semibold">STOP</span> saat selesai</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-cyber-cyan font-bold w-5 text-right">4.</span>
                <p className="flex-1">Tunggu proses <span className="text-yellow-400 font-semibold">encoding ke MP3</span> selesai</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-cyber-cyan font-bold w-5 text-right">5.</span>
                <p className="flex-1">Klik tombol <span className="text-cyber-cyan font-semibold">PLAY</span> untuk mendengarkan rekaman</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-cyber-cyan font-bold w-5 text-right">6.</span>
                <p className="flex-1">Klik tombol <span className="text-cyber-pink font-semibold">DOWNLOAD</span> untuk menyimpan audio MP3</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-cyber-cyan font-bold w-5 text-right">7.</span>
                <p className="flex-1">Setelah selesai, unduh file audio dan simpan di pc/android Anda.</p>
              </div>
              <div className="flex items-start gap-3">
                <span className="text-cyber-cyan font-bold w-5 text-right">8.</span>
                <p className="flex-1">Isi <span className="text-cyber-pink font-semibold">saved progress</span> berdasarkan hasil penilaian dari AI assistant</p>
              </div>
              <div className="mt-4 p-3 bg-cyber-cyan/10 border border-cyber-cyan/30 rounded-lg">
                <p className="text-sm text-cyber-cyan mb-2">
                  <strong>Langkah Selanjutnya:</strong> Buka halaman <a data-tour="recording-gemini-link" href="https://gemini.google.com/app" target="_blank" rel="noopener noreferrer" className="text-cyber-pink hover:text-cyber-pink/80 underline transition-colors">Gemini</a> atau AI assistant lainnya
                </p>
                <p className="text-sm text-cyber-cyan mb-2">
                  Upload rekaman audio MP3 Anda
                </p>
                <p className="text-sm text-cyber-cyan">
                  <strong>Gunakan prompt yang ada di section prompt.</strong>
                </p>
              </div>
            </div>
            
            <div className="mt-4 p-3 bg-cyber-cyan/10 border border-cyber-cyan/30 rounded-lg">
              <p className="text-sm text-cyber-cyan mb-2">
                <strong>Format Audio:</strong> MP3 (128 kbps, mono)
              </p>
              <p className="text-sm text-cyber-cyan">
                <strong>Tip:</strong> Pastikan mikrofon Anda bekerja dengan baik dan berbicara dengan volume yang cukup. Audio akan otomatis dikonversi ke MP3 setelah perekaman.
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (!mounted) return null;
  return createPortal(ui, document.body);
};

export default RecordingControlsButtonMP3;
