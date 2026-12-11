import React, { useState } from 'react';
import {
  Sparkles,
  Calendar,
  Clock,
  Phone,
  ShieldCheck,
  CheckCircle,
  AlertCircle,
  Download,
  Share2,
  ChevronRight,
  Award,
  Film,
  Music,
  Image as ImageIcon,
  Bot,
  Cpu,
  Zap,
  ArrowLeft,
  User,
  Mail,
  School,
  MapPin,
  Check,
  GraduationCap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { WorkshopRegistration } from '../types';

declare global {
  interface Window {
    Razorpay: any;
    fbq?: (...args: any[]) => void;
  }
}

interface LittleAiExplorersViewProps {
  onBackToHome?: () => void;
  onNavigateLogin?: () => void;
}

const CAMP_META = {
  id: 'little-ai-explorers-2026',
  title: 'Little AI Explorers',
  edition: 'Kids Holiday Edition',
  fullTitle: 'Little AI Explorers - Kids Holiday Edition (6 Days Camp)',
  tagline: "This Holiday... Let's Explore the Power of AI!",
  fee: 499,
  originalFee: 999,
  date: '26 Dec – 31 Dec 2026',
  duration: '6 Days Hands-on Camp',
  eligibility: 'Grade 4 to Grade 12',
  venue: 'WeGrow Skill Campus – Srivilliputtur',
  address: '129, North Car Street, Opposite Bombay Textiles, Upstairs Pathras Kids & Gift Shop, Srivilliputtur – 626125.',
  helpline: '+91 93633 37331',
  whatsappDigits: '919363337331',
  posterUrl: '/little-ai-explorers.jpg',
  modules: [
    { icon: Film, text: 'AI Video Creation using Google Flow', color: '#7C3AED' },
    { icon: Music, text: 'Create Your Own AI Song', color: '#EA580C' },
    { icon: ImageIcon, text: 'AI Poster & Design', color: '#2563EB' },
    { icon: Bot, text: 'Chat with AI (ChatGPT / Gemini)', color: '#059669' },
    { icon: Cpu, text: 'Explore AI Tools', color: '#0284C7' },
    { icon: Award, text: 'Official 6-Day Camp Certificate', color: '#D97706' },
  ],
};

export const LittleAiExplorersView: React.FC<LittleAiExplorersViewProps> = ({
  onBackToHome,
  onNavigateLogin,
}) => {
  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [grade, setGrade] = useState('Grade 6');
  const [city, setCity] = useState('Srivilliputtur');
  const [notes, setNotes] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedTicket, setConfirmedTicket] = useState<WorkshopRegistration | null>(null);

  const fireCelebration = () => {
    confetti({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.6 },
      colors: ['#F26A1B', '#FFC21A', '#8B5CF6', '#10B981', '#00E5FF'],
    });
  };

  const scrollToForm = () => {
    const el = document.getElementById('camp-registration-form');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleProceedPayment = async (isSimulation = false) => {
    setErrorMsg('');

    if (!studentName.trim()) {
      setErrorMsg('Please enter the student full name.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 10) {
      setErrorMsg('Please enter a valid 10-digit WhatsApp / mobile number.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid email address to receive the camp pass.');
      return;
    }
    if (!schoolName.trim()) {
      setErrorMsg('Please enter the school name.');
      return;
    }

    setLoading(true);

    try {
      const orderRes = await api.createWorkshopOrder({
        workshopId: CAMP_META.id,
        workshopName: CAMP_META.fullTitle,
        studentName: studentName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        schoolName: schoolName.trim(),
        grade: grade.trim(),
        city: city.trim() || 'Srivilliputtur',
        notes: notes.trim(),
        amount: CAMP_META.fee,
      });

      if (!orderRes || !orderRes.success) {
        throw new Error(orderRes?.message || 'Failed to initiate camp order.');
      }

      if (typeof window.fbq === 'function') {
        window.fbq('track', 'InitiateCheckout', {
          content_name: CAMP_META.fullTitle,
          value: CAMP_META.fee,
          currency: 'INR',
        });
      }

      const orderData = orderRes.data;

      if (isSimulation || typeof window.Razorpay === 'undefined') {
        const simPaymentId = `pay_sim_${Date.now()}`;
        const verifyRes = await api.verifyWorkshopPayment({
          razorpay_order_id: orderData.orderId,
          razorpay_payment_id: simPaymentId,
          razorpay_signature: 'mock_signature_success',
          registrationId: orderData.registrationId,
          workshopId: CAMP_META.id,
          workshopName: CAMP_META.fullTitle,
          studentName: studentName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          schoolName: schoolName.trim(),
          grade,
          city,
          amount: CAMP_META.fee,
        });

        if (verifyRes && verifyRes.success) {
          setConfirmedTicket(verifyRes.data);
          fireCelebration();
          if (typeof window.fbq === 'function') {
            window.fbq('track', 'Purchase', {
              content_name: CAMP_META.fullTitle,
              value: CAMP_META.fee,
              currency: 'INR',
            });
          }
        } else {
          throw new Error(verifyRes?.message || 'Verification failed');
        }
        setLoading(false);
        return;
      }

      const options = {
        key: orderData.keyId || 'rzp_live_TnMVbzGus2s2u0',
        amount: orderData.amount || CAMP_META.fee * 100, // 49900 paise for ₹499
        currency: orderData.currency || 'INR',
        name: 'WeGrow Skill Campus & B School',
        description: `${CAMP_META.title} - ${CAMP_META.edition} (Fee: ₹${CAMP_META.fee})`,
        image: '/wegrow-logo.webp',
        order_id: orderData.orderId,
        handler: async (response: any) => {
          try {
            setLoading(true);
            const verifyRes = await api.verifyWorkshopPayment({
              razorpay_order_id: response.razorpay_order_id || orderData.orderId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature || 'mock_signature_success',
              registrationId: orderData.registrationId,
              workshopId: CAMP_META.id,
              workshopName: CAMP_META.fullTitle,
              studentName: studentName.trim(),
              email: email.trim(),
              phone: phone.trim(),
              schoolName: schoolName.trim(),
              grade,
              city,
              amount: CAMP_META.fee,
            });

            if (verifyRes && verifyRes.success) {
              setConfirmedTicket(verifyRes.data);
              fireCelebration();
              if (typeof window.fbq === 'function') {
                window.fbq('track', 'Purchase', {
                  content_name: CAMP_META.fullTitle,
                  value: CAMP_META.fee,
                  currency: 'INR',
                });
              }
            } else {
              setErrorMsg(verifyRes?.message || 'Payment verification failed. Please contact helpline.');
            }
          } catch (err: any) {
            setErrorMsg(err.message || 'Payment verification encountered an issue.');
          } finally {
            setLoading(false);
          }
        },
        prefill: {
          name: studentName,
          email: email,
          contact: phone,
        },
        notes: {
          registrationId: orderData.registrationId,
          workshopId: CAMP_META.id,
          school: schoolName,
          workshop: CAMP_META.fullTitle,
        },
        theme: {
          color: '#7C3AED',
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (failRes: any) => {
        setErrorMsg(failRes?.error?.description || 'Razorpay payment was not completed.');
        setLoading(false);
      });
      rzp.open();
    } catch (err: any) {
      console.error('Camp order error:', err);
      setErrorMsg(err.message || 'Could not complete registration. Please check connection.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#091235] via-[#17124A] to-[#060C24] text-slate-100 font-sans antialiased relative overflow-x-hidden pb-20 md:pb-12">
      {/* Ambient Glow Lights */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-96 bg-gradient-to-b from-violet-500/20 via-amber-400/10 to-transparent blur-3xl pointer-events-none" />
      <div className="absolute top-48 -left-32 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-20 -right-32 w-96 h-96 bg-orange-500/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Navbar */}
      <header className="sticky top-0 z-50 bg-[#091235]/90 backdrop-blur-md border-b border-white/10 px-3 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          {onBackToHome && (
            <button
              onClick={onBackToHome}
              className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-slate-200 hover:text-white bg-white/10 hover:bg-white/15 px-2.5 sm:px-3 py-1.5 rounded-lg border border-white/15 transition cursor-pointer"
            >
              <ArrowLeft size={13} /> <span className="hidden xs:inline">Back to</span> Portal
            </button>
          )}
          <div className="flex items-center gap-1.5">
            <span className="text-xs sm:text-sm font-black tracking-wider text-amber-400 uppercase">
              WeGrow Skill Campus
            </span>
            <span className="text-[10px] text-purple-300 font-bold hidden sm:inline">&bull; Holiday AI Camp</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href={`tel:${CAMP_META.helpline.replace(/\s+/g, '')}`}
            className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-yellow-300 bg-yellow-400/15 hover:bg-yellow-400/25 px-2.5 sm:px-3 py-1.5 rounded-lg border border-yellow-400/30 transition whitespace-nowrap"
          >
            <Phone size={12} /> <span className="hidden sm:inline">Helpline:</span> {CAMP_META.helpline}
          </a>
          {onNavigateLogin && (
            <button
              onClick={onNavigateLogin}
              className="text-[11px] sm:text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-orange-500 hover:from-violet-700 hover:to-orange-600 px-3 py-1.5 rounded-lg shadow-sm transition whitespace-nowrap cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-10 relative z-10">
        {confirmedTicket ? (
          <div className="max-w-2xl mx-auto bg-gradient-to-br from-[#13194B] to-[#1E1459] border-2 border-amber-400/40 rounded-3xl p-5 sm:p-10 shadow-2xl relative overflow-hidden">
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />

            <div className="text-center relative z-10 mb-6 sm:mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-emerald-500/20 border-2 border-emerald-400 rounded-full mb-3 sm:mb-4 shadow-lg shadow-emerald-500/20 animate-bounce">
                <CheckCircle size={36} className="text-emerald-400" />
              </div>
              <span className="inline-block px-3 py-1 bg-emerald-500/20 text-emerald-300 text-[10px] sm:text-xs font-black tracking-widest uppercase rounded-full border border-emerald-500/40 mb-2">
                Camp Seat Confirmed &bull; Razorpay Verified
              </span>
              <h1 className="text-xl sm:text-3xl font-black text-white">
                Welcome to Little AI Explorers!
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm mt-1">
                Payment of <strong className="text-emerald-300">₹{confirmedTicket.amount || CAMP_META.fee}</strong> received. Your 6-day holiday camp seat is booked!
              </p>
            </div>

            <div className="bg-white/10 border border-white/20 rounded-2xl p-4 sm:p-6 relative z-10 backdrop-blur-md mb-6 shadow-inner">
              <div className="flex items-center justify-between border-b border-white/15 pb-3 mb-3">
                <div>
                  <span className="text-[9px] sm:text-[10px] font-black text-amber-400 uppercase tracking-widest block">
                    WeGrow Official Camp Pass
                  </span>
                  <h3 className="text-base sm:text-lg font-black text-white">
                    {CAMP_META.title} ({CAMP_META.edition})
                  </h3>
                  <p className="text-[11px] sm:text-xs text-purple-200">{CAMP_META.duration} &bull; {CAMP_META.eligibility}</p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] sm:text-[10px] text-slate-300 block uppercase font-bold">Registration ID</span>
                  <span className="text-sm sm:text-lg font-black text-yellow-300 tracking-wider font-mono">
                    {confirmedTicket.registrationId}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-300 block font-medium">Student Name:</span>
                  <span className="text-white font-bold text-sm">{confirmedTicket.studentName}</span>
                </div>
                <div>
                  <span className="text-slate-300 block font-medium">Grade:</span>
                  <span className="text-white font-bold text-sm">{confirmedTicket.grade || grade}</span>
                </div>
                <div>
                  <span className="text-slate-300 block font-medium">School:</span>
                  <span className="text-white font-semibold">{confirmedTicket.schoolName}</span>
                </div>
                <div>
                  <span className="text-slate-300 block font-medium">WhatsApp / Mobile:</span>
                  <span className="text-emerald-300 font-bold">{confirmedTicket.phone}</span>
                </div>
                <div className="sm:col-span-2 pt-2 border-t border-white/10 grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-slate-300 block font-medium">Camp Dates:</span>
                    <span className="text-amber-300 font-extrabold text-xs sm:text-sm">{CAMP_META.date}</span>
                  </div>
                  <div>
                    <span className="text-slate-300 block font-medium">Campus:</span>
                    <span className="text-purple-200 font-extrabold text-xs sm:text-sm">Srivilliputtur</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[11px] sm:text-xs font-black text-emerald-300 uppercase tracking-wider">
                    Paid ₹{confirmedTicket.amount || CAMP_META.fee} &bull; Razorpay Verified
                  </span>
                </div>
                <span className="text-[10px] text-slate-300 font-mono">
                  Ref: {confirmedTicket.razorpayPaymentId || 'pay_online_confirmed'}
                </span>
              </div>
            </div>

            <div className="bg-purple-500/20 border border-purple-400/35 rounded-xl p-3.5 mb-6 relative z-10 text-xs text-purple-100 leading-relaxed">
              <strong className="text-amber-300 block mb-1 font-bold">📲 What Happens Next:</strong>
              1. Confirmation receipt has been sent to your email &amp; WhatsApp.<br />
              2. Venue: <strong>{CAMP_META.venue}</strong> ({CAMP_META.address})<br />
              3. Camp Dates: <strong>{CAMP_META.date}</strong> (6 Days Holiday Edition)<br />
              4. Helpline: <strong>{CAMP_META.helpline}</strong>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 relative z-10">
              <a
                href={`https://wa.me/${CAMP_META.whatsappDigits}?text=${encodeURIComponent(
                  `Hi WeGrow! I registered for Little AI Explorers (6 Days Camp). My Reg ID is ${confirmedTicket.registrationId}.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20BD5A] text-white font-black py-3 px-4 rounded-xl text-xs sm:text-sm shadow-md transition"
              >
                <Share2 size={16} /> Join WhatsApp Support
              </a>

              <button
                onClick={() => window.print()}
                className="flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 text-white font-bold py-3 px-4 rounded-xl text-xs sm:text-sm border border-white/25 transition cursor-pointer"
              >
                <Download size={16} /> Print / Save Pass
              </button>
            </div>

            <div className="text-center mt-5">
              <button
                onClick={() => setConfirmedTicket(null)}
                className="text-xs text-slate-300 hover:text-white underline cursor-pointer"
              >
                Register another student
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
            {/* Left Column: Poster & Camp Details */}
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-purple-500/25 border border-purple-400/40 rounded-full text-amber-300 text-xs font-black tracking-wide uppercase">
                <Sparkles size={13} className="text-yellow-400" />
                6 Days Hands-on Workshop &bull; Grade 4 to Grade 12
              </div>

              <div>
                <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                  Little{' '}
                  <span
                    style={{
                      color: '#FFC21A',
                      textShadow: '0 0 25px rgba(255, 194, 26, 0.45)',
                    }}
                  >
                    AI Explorers
                  </span>
                </h1>
                <p className="text-base sm:text-xl font-bold text-purple-200 mt-0.5">
                  Kids Holiday Edition &bull; 6 Days Camp
                </p>
                <div className="inline-block mt-2 px-3 py-1 rounded-xl bg-amber-500/20 border border-amber-400/35 text-amber-200 font-extrabold text-sm sm:text-base">
                  ✨ {CAMP_META.tagline}
                </div>
              </div>

              {/* Official Poster */}
              <div className="relative rounded-3xl overflow-hidden border-2 border-white/20 hover:border-amber-400/50 shadow-2xl bg-white transition duration-300">
                <img
                  src={CAMP_META.posterUrl}
                  alt="Little AI Explorers - Kids Holiday Edition Poster"
                  className="w-full h-auto object-cover block"
                />
              </div>

              {/* Schedule Bar */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 bg-white/10 border border-white/15 rounded-2xl p-3 sm:p-4 backdrop-blur-md shadow-lg">
                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1.5 sm:gap-2.5">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-500/25 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                    <Calendar size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] font-bold text-slate-300 uppercase block">Dates</span>
                    <span className="text-[11px] sm:text-xs font-black text-white block">
                      {CAMP_META.date}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1.5 sm:gap-2.5">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-purple-500/25 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
                    <Clock size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] font-bold text-slate-300 uppercase block">Duration</span>
                    <span className="text-[11px] sm:text-xs font-black text-white block">
                      6 Days Camp
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1.5 sm:gap-2.5">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-emerald-500/25 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                    <GraduationCap size={16} />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[9px] sm:text-[10px] font-bold text-slate-300 uppercase block">Grades</span>
                    <span className="text-[11px] sm:text-xs font-black text-white block">
                      Grade 4 – 12
                    </span>
                  </div>
                </div>
              </div>

              {/* Venue Banner */}
              <div className="bg-white/10 border border-white/15 rounded-2xl p-3.5 sm:p-4 backdrop-blur-md flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/25 border border-emerald-500/40 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                  <MapPin size={18} />
                </div>
                <div className="text-xs">
                  <span className="font-black text-amber-300 block text-xs sm:text-sm">
                    {CAMP_META.venue}
                  </span>
                  <p className="text-slate-200 mt-0.5 leading-relaxed text-[11px] sm:text-xs">
                    {CAMP_META.address}
                  </p>
                </div>
              </div>

              {/* Camp Modules */}
              <div className="bg-white/10 border border-white/15 rounded-2xl p-4 sm:p-5 backdrop-blur-md space-y-3">
                <h3 className="text-xs sm:text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Sparkles size={15} className="text-yellow-400" />
                  What Kids Will Explore in 6 Days:
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {CAMP_META.modules.map((mod, idx) => {
                    const IconComp = mod.icon;
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 bg-white/10 p-2.5 rounded-xl border border-white/10"
                      >
                        <div
                          className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${mod.color}30` }}
                        >
                          <IconComp size={14} style={{ color: '#FDE68A' }} />
                        </div>
                        <span className="text-slate-100 font-semibold text-[11px] sm:text-xs">{mod.text}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mobile CTA */}
              <div className="block lg:hidden text-center pt-1">
                <button
                  type="button"
                  onClick={scrollToForm}
                  className="w-full bg-gradient-to-r from-violet-600 to-orange-500 text-white font-extrabold py-3 px-4 rounded-xl text-sm shadow-lg flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Register Now for ₹{CAMP_META.fee}</span>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Right Column: Registration Form & Razorpay Gateway */}
            <div className="lg:col-span-6" id="camp-registration-form">
              <div className="bg-white text-slate-900 rounded-3xl p-5 sm:p-8 shadow-2xl border-4 border-purple-500/20 relative">
                <div className="border-b border-slate-200 pb-4 mb-5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-black tracking-widest text-violet-700 uppercase">
                      Kids Holiday Edition &bull; 6 Days
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-black border border-rose-300">
                      Camp Fee: ₹{CAMP_META.fee}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-[#0B1F4D]">
                    Register for Little AI Explorers
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    26 Dec – 31 Dec &bull; Grade 4 to Grade 12 &bull; Srivilliputtur Campus
                  </p>
                </div>

                {errorMsg && (
                  <div className="mb-4 bg-rose-50 border-2 border-rose-300 text-rose-800 text-xs p-3 rounded-xl flex items-center gap-2">
                    <AlertCircle size={16} className="text-rose-600 shrink-0" />
                    <span className="font-semibold">{errorMsg}</span>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleProceedPayment(false);
                  }}
                  className="space-y-4"
                >
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Student Full Name <span className="text-orange-600">*</span>
                    </label>
                    <div className="relative">
                      <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="e.g. Aarav Karthik"
                        className="w-full bg-slate-50 hover:bg-white focus:bg-white text-slate-900 border-2 border-slate-200 focus:border-violet-600 focus:ring-4 focus:ring-violet-500/15 rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-[15px] sm:text-sm font-semibold transition outline-none placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Parent / Student WhatsApp <span className="text-orange-600">*</span>
                      </label>
                      <div className="relative">
                        <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="tel"
                          required
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="e.g. 9876543210"
                          maxLength={12}
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white text-slate-900 border-2 border-slate-200 focus:border-violet-600 focus:ring-4 focus:ring-violet-500/15 rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-[15px] sm:text-sm font-semibold transition outline-none placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Email Address <span className="text-orange-600">*</span>
                      </label>
                      <div className="relative">
                        <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="parent@gmail.com"
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white text-slate-900 border-2 border-slate-200 focus:border-violet-600 focus:ring-4 focus:ring-violet-500/15 rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-[15px] sm:text-sm font-semibold transition outline-none placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      School Name <span className="text-orange-600">*</span>
                    </label>
                    <div className="relative">
                      <School size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        value={schoolName}
                        onChange={(e) => setSchoolName(e.target.value)}
                        placeholder="e.g. Wisdom Wealth International School"
                        className="w-full bg-slate-50 hover:bg-white focus:bg-white text-slate-900 border-2 border-slate-200 focus:border-violet-600 focus:ring-4 focus:ring-violet-500/15 rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-[15px] sm:text-sm font-semibold transition outline-none placeholder:text-slate-400"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Grade (4 to 12) <span className="text-orange-600">*</span>
                      </label>
                      <select
                        value={grade}
                        onChange={(e) => setGrade(e.target.value)}
                        className="w-full bg-slate-50 hover:bg-white focus:bg-white text-slate-900 border-2 border-slate-200 focus:border-violet-600 focus:ring-4 focus:ring-violet-500/15 rounded-xl px-3 py-2.5 sm:py-3 text-[15px] sm:text-sm font-semibold transition outline-none"
                      >
                        <option value="Grade 4">Grade 4</option>
                        <option value="Grade 5">Grade 5</option>
                        <option value="Grade 6">Grade 6</option>
                        <option value="Grade 7">Grade 7</option>
                        <option value="Grade 8">Grade 8</option>
                        <option value="Grade 9">Grade 9</option>
                        <option value="Grade 10">Grade 10</option>
                        <option value="Grade 11">Grade 11</option>
                        <option value="Grade 12">Grade 12</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        City / Town
                      </label>
                      <div className="relative">
                        <MapPin size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="e.g. Srivilliputtur / Sivakasi"
                          className="w-full bg-slate-50 hover:bg-white focus:bg-white text-slate-900 border-2 border-slate-200 focus:border-violet-600 focus:ring-4 focus:ring-violet-500/15 rounded-xl pl-10 pr-4 py-2.5 sm:py-3 text-[15px] sm:text-sm font-semibold transition outline-none placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Camp Fee Box */}
                  <div className="bg-violet-50 border-2 border-violet-200 rounded-2xl p-4 my-4">
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
                      <span>6-Day Holiday AI Camp Fee:</span>
                      <span className="line-through text-slate-400 font-semibold">₹{CAMP_META.originalFee}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                      <span>Kids Holiday Special Offer:</span>
                      <span className="text-emerald-700 font-black">- ₹{CAMP_META.originalFee - CAMP_META.fee}</span>
                    </div>
                    <div className="h-px bg-violet-200 my-2" />
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black text-[#0B1F4D] uppercase block">
                          Total Camp Fee Payable:
                        </span>
                        <span className="text-[10px] text-slate-500">26 Dec – 31 Dec &bull; 6 Days + Certificate</span>
                      </div>
                      <div className="text-right">
                        <span className="text-2xl sm:text-3xl font-black text-violet-700">₹{CAMP_META.fee}</span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-violet-600 via-purple-600 to-orange-500 hover:from-violet-700 hover:to-orange-600 text-white font-black py-3.5 sm:py-4 px-6 rounded-2xl text-base shadow-xl shadow-purple-500/30 flex items-center justify-center gap-2 transition transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {loading ? (
                      <div className="flex items-center gap-2 text-sm">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Opening Razorpay Secure Gateway...</span>
                      </div>
                    ) : (
                      <>
                        <ShieldCheck size={20} className="text-yellow-300" />
                        <span>Pay ₹{CAMP_META.fee} &amp; Confirm Camp Seat</span>
                        <ChevronRight size={18} />
                      </>
                    )}
                  </button>

                  <div className="text-center pt-1">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleProceedPayment(true)}
                      className="text-[11px] text-slate-500 hover:text-violet-700 transition flex items-center justify-center gap-1 mx-auto cursor-pointer"
                    >
                      <Zap size={12} className="text-amber-500" />
                      <span>Instant Simulation (No-Gateway Test Pass)</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-center gap-3 pt-2 text-[11px] text-slate-500 border-t border-slate-200">
                    <span className="flex items-center gap-1 font-medium">
                      <ShieldCheck size={13} className="text-emerald-600" /> Razorpay Secured
                    </span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1 font-medium">
                      <Check size={13} className="text-violet-600" /> Instant Camp Pass
                    </span>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bar */}
      {!confirmedTicket && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#091235]/95 backdrop-blur-lg border-t border-purple-500/40 p-3 flex items-center justify-between shadow-2xl">
          <div>
            <span className="text-[10px] text-slate-300 font-bold uppercase block leading-none">
              Little AI Explorers
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="text-xl font-black text-amber-300">₹{CAMP_META.fee}</span>
              <span className="text-[10px] text-slate-400 line-through">₹{CAMP_META.originalFee}</span>
            </div>
          </div>

          <button
            onClick={scrollToForm}
            className="bg-gradient-to-r from-violet-600 to-orange-500 text-white font-black text-xs px-5 py-2.5 rounded-xl shadow-lg flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <span>Register ₹{CAMP_META.fee}</span>
            <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#060C24] py-8 text-center text-xs text-slate-400">
        <p className="font-bold text-slate-200">
          WeGrow Skill Campus &amp; B School &bull; Srivilliputtur
        </p>
        <p className="mt-1">
          Helpline: <strong className="text-amber-400">{CAMP_META.helpline}</strong> &bull; {CAMP_META.address}
        </p>
      </footer>
    </div>
  );
};
