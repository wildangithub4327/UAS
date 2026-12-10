import React, { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { submitContactMessage } from '@/src/lib/firestoreService';
import { mapFirebaseErrorMessage, VALIDATION_LIMITS } from '@/src/lib/validation';
import { useToast } from '@/src/contexts/ToastContext';
import { Button, Card, Input, Textarea } from '@/src/components/ui/DesignSystem';

export function KontakPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errs: Record<string, string> = {};
    if (name.trim().length < VALIDATION_LIMITS.picName.min) {
      errs.name = 'Nama lengkap minimal 2 karakter.';
    }
    if (!VALIDATION_LIMITS.email.pattern.test(email.trim())) {
      errs.email = 'Masukkan alamat email yang valid.';
    }
    if (subject.trim().length < VALIDATION_LIMITS.contactSubject.min) {
      errs.subject = 'Subjek minimal 3 karakter.';
    }
    if (message.trim().length < VALIDATION_LIMITS.contactMessage.min) {
      errs.message = 'Pesan minimal 10 karakter.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !validate()) return;

    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      showToast('Pesan Anda berhasil dikirim ke tim BangBin.', 'success');
    } catch (err) {
      showToast(mapFirebaseErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-bangbin-gray/50 py-14 sm:py-20">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-extrabold text-bangbin-orange mb-2">Hubungi Tim Kami</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-bangbin-ink mb-3">
            Kontak BangBin
          </h1>
          <p className="text-base text-bangbin-muted leading-relaxed">
            Punya pertanyaan mengenai lokasi DropBin, pengajuan kemitraan, atau kolaborasi program
            daur ulang? Kirimkan pesan Anda melalui formulir berikut.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Info */}
          <div className="lg:col-span-5 space-y-5">
            <Card className="p-6 sm:p-8 space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-bangbin-green-light text-bangbin-green flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-bangbin-ink mb-1">
                    Kantor & Pusat Sortir
                  </h2>
                  <p className="text-sm text-bangbin-muted leading-relaxed">
                    Jl. Raya Lenteng Agung No. 24, Jagakarsa, Jakarta Selatan 12640
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-bangbin-orange-light text-bangbin-orange flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-bangbin-ink mb-1">Telepon Layanan</h2>
                  <p className="text-sm text-bangbin-muted tabular-nums">+62 21 7888 4510</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-bangbin-green-light text-bangbin-green flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-bangbin-ink mb-1">Email Resmi</h2>
                  <p className="text-sm text-bangbin-muted">halo@bangbin.id</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-bangbin-gray text-bangbin-ink flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-bangbin-ink mb-1">Jam Operasional</h2>
                  <p className="text-sm text-bangbin-muted">Senin – Sabtu, 08:00 – 17:00 WIB</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7">
            <Card className="p-6 sm:p-8">
              {sent ? (
                <div className="py-8 text-center space-y-4">
                  <div className="mx-auto w-14 h-14 rounded-2xl bg-bangbin-green-light text-bangbin-green flex items-center justify-center">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h2 className="text-xl font-extrabold text-bangbin-ink">
                    Pesan Anda Telah Terkirim
                  </h2>
                  <p className="text-sm text-bangbin-muted max-w-md mx-auto leading-relaxed">
                    Terima kasih telah menghubungi BangBin. Pesan Anda tersimpan di sistem kami dan
                    akan ditinjau oleh tim Admin.
                  </p>
                  <Button variant="outline" onClick={() => setSent(false)}>
                    Kirim Pesan Lainnya
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <h2 className="text-xl font-extrabold text-bangbin-ink">Kirim Pesan</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Nama Lengkap"
                      placeholder="Masukkan nama Anda"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      error={errors.name}
                      maxLength={VALIDATION_LIMITS.picName.max}
                      required
                    />
                    <Input
                      label="Alamat Email"
                      type="email"
                      placeholder="nama@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      error={errors.email}
                      maxLength={VALIDATION_LIMITS.email.max}
                      required
                    />
                  </div>
                  <Input
                    label="Subjek"
                    placeholder="Contoh: Usulan Lokasi DropBin Baru"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    error={errors.subject}
                    maxLength={VALIDATION_LIMITS.contactSubject.max}
                    required
                  />
                  <Textarea
                    label="Isi Pesan"
                    rows={5}
                    placeholder="Tuliskan pertanyaan atau informasi yang ingin Anda sampaikan..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    error={errors.message}
                    maxLength={VALIDATION_LIMITS.contactMessage.max}
                    required
                  />
                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      variant="orange"
                      size="lg"
                      loading={submitting}
                      icon={<Send className="w-4 h-4" />}
                    >
                      Kirim Pesan
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          </div>
        </div>
      </div>
      {/* Catatan: Halaman Kontak tidak menampilkan bagian artikel sesuai spesifikasi */}
    </div>
  );
}
