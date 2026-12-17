import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { api } from '../api';
import type { Complaint } from '../types';

export function ComplaintConfirmationPage() {
  const { code } = useParams();
  const location = useLocation();
  const stateTicket = (location.state as { ticket?: Complaint } | null)?.ticket;
  const [ticket, setTicket] = useState<Partial<Complaint> | null>(stateTicket || null);

  useEffect(() => {
    if (!ticket && code) {
      api.trackComplaint(code).then(setTicket).catch(console.error);
    }
  }, [ticket, code]);

  return (
    <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-[72px] py-[46px] space-y-[22px] animate-page-enter">
      <div className="space-y-[7px]">
        <p className="font-bold text-[12px] leading-[17px] text-[#0B2D6B] tracking-wide">
          STUDENT SUPPORT  /  CONFIRMATION
        </p>
        <h1 className="font-bold text-[40px] sm:text-[51px] leading-[1.1] tracking-[-1.53px] text-[#0B1B3A]">
          Complaint submitted
        </h1>
        <p className="text-[16px] leading-[23px] text-[#475B7A]">
          Your welfare report has been logged with the RUNSA Secretariat.
        </p>
      </div>

      {/* Receipt Card (matches Figma Complaint receipt) */}
      <div className="bg-[#E8EFFA] border border-[#D4E0F2] rounded-[15px] p-[24px] sm:p-8 space-y-[15px]">
        <span className="inline-block bg-white px-[10px] py-[5px] rounded-full font-bold text-[11px] text-[#0B2D6B]">
          ✓  SUBMITTED TO WELFARE DESK
        </span>

        <h2 className="font-bold text-[27px] leading-[38px] text-[#0B1B3A]">
          {ticket?.subject || 'Campus Welfare Report'}
        </h2>

        <p className="font-semibold text-[15px] text-[#0B2D6B]">
          Reference: {ticket?.tracking_code || code}
        </p>

        <p className="text-[16px] leading-[23px] text-[#475B7A] max-w-3xl">
          The RUNSA Welfare Directorate will review your submission and post updates to this reference code. Keep your reference code handy to track resolution progress.
        </p>

        <div className="flex flex-wrap gap-[10px] pt-2">
          <Link
            to="/"
            className="bg-[#0B2D6B] hover:bg-[#163F87] text-white font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition"
          >
            Return to student hub
          </Link>
          <Link
            to="/complaints"
            className="bg-white border border-[#DCE4F0] hover:bg-[#F5F7FB] text-[#0B2D6B] font-semibold text-[14px] px-[16px] py-[11px] rounded-[9px] transition"
          >
            Back to complaint form
          </Link>
        </div>
      </div>
    </div>
  );
}
