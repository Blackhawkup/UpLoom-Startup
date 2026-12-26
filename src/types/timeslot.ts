export type InterviewSlotStatus = 'available' | 'booked';

export interface AvailableInterviewSlot {
  id: string;
  slotDate: string; // YYYY-MM-DD (IST)
  startTime: string; // HH:MM (24h IST)
  startsAt: string; // ISO UTC timestamp
  endsAt: string; // ISO UTC timestamp (+30 mins)
}

export interface InterviewSlot extends AvailableInterviewSlot {
  status: InterviewSlotStatus;
  candidateName: string | null;
  topic: string | null;
  candidateEmail: string | null;
  candidatePhone: string | null;
  bookedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BookInterviewSlotInput {
  slotId: string;
  name: string;
  topic: string;
  email: string;
  phone: string;
}

export interface BookingConfirmation {
  id: string;
  slotDate: string;
  startTime: string;
  startsAt: string;
  endsAt: string;
  bookedAt: string;
  name: string;
  topic: string;
  email: string;
  phone: string;
}
