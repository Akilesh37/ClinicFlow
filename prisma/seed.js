const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding healthcare database...');

  // Clean existing tables in order
  await prisma.notificationLog.deleteMany({});
  await prisma.medicationDoseLog.deleteMany({});
  await prisma.postVisitSummary.deleteMany({});
  await prisma.prescription.deleteMany({});
  await prisma.consultationNote.deleteMany({});
  await prisma.preVisitSummary.deleteMany({});
  await prisma.symptomReport.deleteMany({});
  await prisma.appointment.deleteMany({});
  await prisma.slot.deleteMany({});
  await prisma.doctorLeave.deleteMany({});
  await prisma.doctorProfile.deleteMany({});
  await prisma.patientProfile.deleteMany({});
  await prisma.user.deleteMany({});

  const passwordHash = await bcrypt.hash('password123', 10);
  const adminPasswordHash = await bcrypt.hash('admin123', 10);

  // 1. Create Admin User
  const admin = await prisma.user.create({
    data: {
      email: 'admin@clinicflow.com',
      passwordHash: adminPasswordHash,
      name: 'Dr. Eleanor Vance (Chief Administrator)',
      role: 'ADMIN',
      phone: '+1 (555) 019-2831',
    },
  });

  // 2. Create Doctors
  const doctorsData = [
    {
      name: 'Dr. Sarah Jenkins, MD',
      email: 'dr.sarah@clinicflow.com',
      phone: '+1 (555) 234-5678',
      specialization: 'Cardiology',
      experienceYears: 12,
      consultationFee: 120.0,
      slotDurationMinutes: 30,
      workingDays: 'MON,TUE,WED,THU,FRI',
      startTime: '09:00',
      endTime: '17:00',
      bio: 'Board-certified Cardiologist specializing in hypertension, preventative cardiology, and heart failure management.',
    },
    {
      name: 'Dr. Marcus Chen, MD',
      email: 'dr.marcus@clinicflow.com',
      phone: '+1 (555) 345-6789',
      specialization: 'Dermatology',
      experienceYears: 8,
      consultationFee: 95.0,
      slotDurationMinutes: 20,
      workingDays: 'MON,TUE,WED,THU,FRI,SAT',
      startTime: '10:00',
      endTime: '18:00',
      bio: 'Expert in clinical dermatology, acne treatments, eczema, and skin cancer screenings.',
    },
    {
      name: 'Dr. Priya Sharma, MD',
      email: 'dr.priya@clinicflow.com',
      phone: '+1 (555) 456-7890',
      specialization: 'Neurology',
      experienceYears: 15,
      consultationFee: 150.0,
      slotDurationMinutes: 45,
      workingDays: 'MON,TUE,WED,THU',
      startTime: '09:00',
      endTime: '16:00',
      bio: 'Senior Neurologist focusing on migraines, peripheral neuropathy, and cognitive disorders.',
    },
    {
      name: 'Dr. Emily Watson, MD',
      email: 'dr.emily@clinicflow.com',
      phone: '+1 (555) 567-8901',
      specialization: 'General Medicine',
      experienceYears: 10,
      consultationFee: 75.0,
      slotDurationMinutes: 30,
      workingDays: 'MON,TUE,WED,THU,FRI',
      startTime: '08:30',
      endTime: '16:30',
      bio: 'Primary care physician committed to holistic adult health, metabolic wellness, and acute care.',
    },
    {
      name: 'Dr. David Rodriguez, MD',
      email: 'dr.david@clinicflow.com',
      phone: '+1 (555) 678-9012',
      specialization: 'Orthopedics',
      experienceYears: 14,
      consultationFee: 130.0,
      slotDurationMinutes: 30,
      workingDays: 'MON,WED,FRI',
      startTime: '09:00',
      endTime: '17:00',
      bio: 'Orthopedic specialist focusing on joint pain, sports injuries, and spine rehabilitation.',
    },
  ];

  const createdDoctors = [];

  for (const doc of doctorsData) {
    const user = await prisma.user.create({
      data: {
        email: doc.email,
        passwordHash,
        name: doc.name,
        role: 'DOCTOR',
        phone: doc.phone,
        doctorProfile: {
          create: {
            specialization: doc.specialization,
            experienceYears: doc.experienceYears,
            consultationFee: doc.consultationFee,
            slotDurationMinutes: doc.slotDurationMinutes,
            workingDays: doc.workingDays,
            startTime: doc.startTime,
            endTime: doc.endTime,
            bio: doc.bio,
            isAvailable: true,
          },
        },
      },
      include: {
        doctorProfile: true,
      },
    });
    createdDoctors.push(user);
  }

  // 3. Create Patients
  const patientsData = [
    {
      name: 'Alex Johnson',
      email: 'alex.johnson@example.com',
      phone: '+1 (555) 987-6543',
      dateOfBirth: '1988-04-14',
      gender: 'Male',
      bloodGroup: 'O+',
      allergies: 'Penicillin, Shellfish',
      chronicConditions: 'Mild Hypertension',
      emergencyContactName: 'Rachel Johnson',
      emergencyContactPhone: '+1 (555) 987-6540',
    },
    {
      name: 'Sophia Patel',
      email: 'sophia.patel@example.com',
      phone: '+1 (555) 876-5432',
      dateOfBirth: '1995-11-23',
      gender: 'Female',
      bloodGroup: 'A+',
      allergies: 'Sulfa drugs',
      chronicConditions: 'None',
      emergencyContactName: 'Karan Patel',
      emergencyContactPhone: '+1 (555) 876-5400',
    },
    {
      name: 'James Wilson',
      email: 'james.wilson@example.com',
      phone: '+1 (555) 765-4321',
      dateOfBirth: '1976-02-08',
      gender: 'Male',
      bloodGroup: 'B+',
      allergies: 'None',
      chronicConditions: 'Type 2 Diabetes',
      emergencyContactName: 'Laura Wilson',
      emergencyContactPhone: '+1 (555) 765-4300',
    },
  ];

  const createdPatients = [];

  for (const pat of patientsData) {
    const user = await prisma.user.create({
      data: {
        email: pat.email,
        passwordHash,
        name: pat.name,
        role: 'PATIENT',
        phone: pat.phone,
        patientProfile: {
          create: {
            dateOfBirth: pat.dateOfBirth,
            gender: pat.gender,
            bloodGroup: pat.bloodGroup,
            allergies: pat.allergies,
            chronicConditions: pat.chronicConditions,
            emergencyContactName: pat.emergencyContactName,
            emergencyContactPhone: pat.emergencyContactPhone,
          },
        },
      },
      include: {
        patientProfile: true,
      },
    });
    createdPatients.push(user);
  }

  // 4. Generate Slots for next 7 days for each doctor
  const today = new Date();
  const dateStrings = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dateStrings.push(d.toISOString().split('T')[0]);
  }

  const timeSlots = [
    { start: '09:00', end: '09:30' },
    { start: '09:30', end: '10:00' },
    { start: '10:00', end: '10:30' },
    { start: '10:30', end: '11:00' },
    { start: '11:00', end: '11:30' },
    { start: '11:30', end: '12:00' },
    { start: '14:00', end: '14:30' },
    { start: '14:30', end: '15:00' },
    { start: '15:00', end: '15:30' },
    { start: '15:30', end: '16:00' },
    { start: '16:00', end: '16:30' },
  ];

  const allCreatedSlots = [];

  for (const doc of createdDoctors) {
    for (const dateStr of dateStrings) {
      for (const t of timeSlots) {
        const slot = await prisma.slot.create({
          data: {
            doctorId: doc.doctorProfile.id,
            date: dateStr,
            startTime: t.start,
            endTime: t.end,
            status: 'AVAILABLE',
          },
        });
        allCreatedSlots.push({ ...slot, doctorUserId: doc.id });
      }
    }
  }

  // 5. Create Sample Active & Completed Appointments with Rich AI Triage & Post-Visit Summaries
  const todayStr = dateStrings[0];
  const tomorrowStr = dateStrings[1];

  // Appointment 1: Today for Alex with Dr. Sarah (Cardiology) - HIGH URGENCY
  const slot1 = allCreatedSlots.find(
    (s) => s.date === todayStr && s.startTime === '10:00' && s.doctorUserId === createdDoctors[0].id
  );

  if (slot1) {
    await prisma.slot.update({
      where: { id: slot1.id },
      data: { status: 'BOOKED' },
    });

    const apt1 = await prisma.appointment.create({
      data: {
        appointmentNumber: 'APT-2026-0001',
        patientId: createdPatients[0].id,
        doctorId: createdDoctors[0].id,
        slotId: slot1.id,
        date: todayStr,
        startTime: '10:00',
        endTime: '10:30',
        status: 'CONFIRMED',
        symptomReport: {
          create: {
            chiefComplaint: 'Substernal chest tightness radiating to left shoulder with shortness of breath on mild exertion.',
            duration: '3 days',
            painScale: 7,
            symptomsList: 'Chest heaviness, Dizziness, Sweating, Mild nausea',
            allergies: 'Penicillin',
            currentMedications: 'Lisinopril 10mg daily',
            rawInput: 'Patient reports progressive chest discomfort when walking up stairs for 3 days.',
          },
        },
        preVisitSummary: {
          create: {
            urgencyLevel: 'HIGH',
            chiefComplaintSummary: 'Exertional substernal chest discomfort with radiation to left shoulder and autonomic symptoms (diaphoresis, nausea) in a patient with hypertension.',
            triageRationale: 'High clinical suspicion for unstable angina or atypical acute coronary syndrome given exertional onset, radiation, and autonomic accompaniment.',
            suggestedDoctorQuestions: JSON.stringify([
              'Does the pain resolve completely with rest, and what is the exact duration of each episode?',
              'Have there been any syncopal (fainting) episodes or palpitations?',
              'Are there any associated gastric reflux symptoms or relation to heavy meals?'
            ]),
            redFlags: JSON.stringify([
              'Pain radiating to left arm/jaw',
              'Exertional onset with diaphoresis',
              'Known hypertension history'
            ]),
            generatedBy: 'AI',
          },
        },
      },
    });
  }

  // Appointment 2: Tomorrow for Sophia with Dr. Marcus (Dermatology) - MEDIUM URGENCY
  const slot2 = allCreatedSlots.find(
    (s) => s.date === tomorrowStr && s.startTime === '11:00' && s.doctorUserId === createdDoctors[1].id
  );

  if (slot2) {
    await prisma.slot.update({
      where: { id: slot2.id },
      data: { status: 'BOOKED' },
    });

    await prisma.appointment.create({
      data: {
        appointmentNumber: 'APT-2026-0002',
        patientId: createdPatients[1].id,
        doctorId: createdDoctors[1].id,
        slotId: slot2.id,
        date: tomorrowStr,
        startTime: '11:00',
        endTime: '11:30',
        status: 'CONFIRMED',
        symptomReport: {
          create: {
            chiefComplaint: 'Erythematous pruritic rash across bilateral forearms and neck after using new cosmetic formulation.',
            duration: '5 days',
            painScale: 4,
            symptomsList: 'Intense itching, Redness, Flaking skin, Mild swelling',
            allergies: 'Sulfa drugs',
            currentMedications: 'None',
          },
        },
        preVisitSummary: {
          create: {
            urgencyLevel: 'MEDIUM',
            chiefComplaintSummary: 'Acute contact dermatitis with pruritic erythematous papules and mild edema localized to forearms and neck following cosmetic exposure.',
            triageRationale: 'Moderate discomfort and spreading rash without systemic anaphylaxis or airway involvement.',
            suggestedDoctorQuestions: JSON.stringify([
              'What specific ingredients or new products were introduced prior to the rash onset?',
              'Have you noticed any blisters, fluid oozing, or warmth in the affected skin?',
              'Have over-the-counter antihistamines or hydrocortisone creams provided any relief?'
            ]),
            redFlags: JSON.stringify([
              'Watch for secondary bacterial infection if weeping or crusting develops'
            ]),
            generatedBy: 'AI',
          },
        },
      },
    });
  }

  // Appointment 3: Completed Visit for James with Dr. Emily (General Medicine) - with Post-visit summary & Medication logs
  const slot3 = allCreatedSlots.find(
    (s) => s.date === todayStr && s.startTime === '09:00' && s.doctorUserId === createdDoctors[3].id
  );

  if (slot3) {
    await prisma.slot.update({
      where: { id: slot3.id },
      data: { status: 'BOOKED' },
    });

    const completedApt = await prisma.appointment.create({
      data: {
        appointmentNumber: 'APT-2026-0003',
        patientId: createdPatients[2].id,
        doctorId: createdDoctors[3].id,
        slotId: slot3.id,
        date: todayStr,
        startTime: '09:00',
        endTime: '09:30',
        status: 'COMPLETED',
        symptomReport: {
          create: {
            chiefComplaint: 'Follow-up for glycemic control and mild bilateral lower extremity tingling.',
            duration: '2 weeks',
            painScale: 2,
            symptomsList: 'Peripheral numbness, Increased thirst, Fatigue',
            allergies: 'None',
            currentMedications: 'Metformin 500mg twice daily',
          },
        },
        preVisitSummary: {
          create: {
            urgencyLevel: 'LOW',
            chiefComplaintSummary: 'Routine diabetes management review with early sensory peripheral neuropathy signs.',
            triageRationale: 'Stable chronic condition check-in without acute hyper/hypoglycemic crisis signs.',
            suggestedDoctorQuestions: JSON.stringify([
              'What have your fasting blood glucose levels averaged over the past 2 weeks?',
              'Has the tingling sensation affected your balance or sleep quality?',
              'When was your last comprehensive diabetic foot and dilated eye exam?'
            ]),
            redFlags: JSON.stringify([]),
            generatedBy: 'AI',
          },
        },
        consultationNote: {
          create: {
            doctorId: createdDoctors[3].doctorProfile.id,
            vitals: JSON.stringify({ bp: '128/82', pulse: 74, temp: '98.6F', weight: '78kg', spO2: '99%' }),
            examinationNotes: 'Monofilament sensory test reveals mild reduced vibration sense at bilateral great toes. Foot pulses intact, skin clean without ulceration.',
            clinicalDiagnosis: 'Type 2 Diabetes Mellitus with mild early sensory neuropathy. Well-controlled systemic vitals.',
            followUpDate: '2026-11-20',
            followUpInstructions: 'Return in 3 months for HbA1c testing and repeat monofilament sensory examination.',
            prescription: {
              create: {
                items: JSON.stringify([
                  {
                    medicineName: 'Metformin XR',
                    dosage: '500mg',
                    frequency: '1-0-1',
                    timing: 'After meals',
                    durationDays: 90,
                    instructions: 'Take 1 tablet after breakfast and 1 tablet after dinner with water.',
                  },
                  {
                    medicineName: 'Alpha-Lipoic Acid (ALA)',
                    dosage: '600mg',
                    frequency: '1-0-0',
                    timing: 'Morning before food',
                    durationDays: 60,
                    instructions: 'Antioxidant nerve support. Take 1 capsule in morning on empty stomach.',
                  },
                  {
                    medicineName: 'Methylcobalamin (Vitamin B12)',
                    dosage: '1500mcg',
                    frequency: '0-1-0',
                    timing: 'After lunch',
                    durationDays: 30,
                    instructions: 'Nerve health supplement.',
                  },
                ]),
                lifestyleAdvice: '30 minutes of brisk walking 5 days a week. Daily self-inspection of feet.',
              },
            },
          },
        },
        postVisitSummary: {
          create: {
            patientFriendlySummary: 'Your blood sugar is on track and your blood pressure is in a healthy range. We detected very mild nerve tingling in your toes, which is common in diabetes. We updated your medicine to extended-release Metformin to be gentler on your stomach and added nerve-protective vitamins.',
            simplifiedPrescription: JSON.stringify([
              {
                medicine: 'Metformin XR (500mg)',
                when: 'Twice daily (Morning & Night)',
                how: 'Take 1 pill after breakfast and 1 pill after dinner.',
                purpose: 'Controls blood sugar levels smoothly throughout the day.'
              },
              {
                medicine: 'Alpha-Lipoic Acid (600mg)',
                when: 'Once daily (Morning)',
                how: 'Take 1 capsule on an empty stomach with a glass of water.',
                purpose: 'Nerve support antioxidant to soothe foot tingling.'
              },
              {
                medicine: 'Vitamin B12 (1500mcg)',
                when: 'Once daily (Afternoon)',
                how: 'Take 1 tablet after lunch.',
                purpose: 'Replenishes nerve vitamins.'
              }
            ]),
            keyPrecautions: JSON.stringify([
              'Check your feet every night before bed for any cuts or blisters.',
              'Stay well hydrated and do not skip morning breakfast after medication.',
              'Avoid walking barefoot on hard or hot surfaces.'
            ]),
            whenToSeekEmergency: JSON.stringify([
              'Fasting blood sugar spikes above 300 mg/dL or drops below 70 mg/dL accompanied by shakiness/sweating.',
              'Sudden numbness or weakness on one side of your body.'
            ]),
            followUpInstructions: 'Schedule a routine check-up with Dr. Emily in 3 months (November 2026) for your regular HbA1c test.',
            generatedBy: 'AI',
          },
        },
      },
    });

    // Generate dose logs for James for today
    const doses = [
      { med: 'Metformin XR (500mg)', dosage: '500mg', freq: '1-0-1', slot: 'MORNING', time: '08:00', status: 'TAKEN' },
      { med: 'Alpha-Lipoic Acid', dosage: '600mg', freq: '1-0-0', slot: 'MORNING', time: '08:00', status: 'TAKEN' },
      { med: 'Vitamin B12', dosage: '1500mcg', freq: '0-1-0', slot: 'AFTERNOON', time: '13:00', status: 'PENDING' },
      { med: 'Metformin XR (500mg)', dosage: '500mg', freq: '1-0-1', slot: 'NIGHT', time: '20:00', status: 'PENDING' },
    ];

    for (const d of doses) {
      await prisma.medicationDoseLog.create({
        data: {
          appointmentId: completedApt.id,
          patientId: createdPatients[2].id,
          medicineName: d.med,
          dosage: d.dosage,
          frequency: d.freq,
          scheduledSlot: d.slot,
          scheduledTime: d.time,
          date: todayStr,
          status: d.status,
          takenAt: d.status === 'TAKEN' ? new Date() : null,
        },
      });
    }
  }

  console.log('✅ Database seeded successfully!');
  console.log('==============================================');
  console.log('🔑 TEST ACCOUNTS CREATED:');
  console.log('• Admin:   admin@clinicflow.com   / admin123');
  console.log('• Doctor:  dr.sarah@clinicflow.com / password123 (Cardiology)');
  console.log('• Doctor:  dr.marcus@clinicflow.com / password123 (Dermatology)');
  console.log('• Doctor:  dr.emily@clinicflow.com  / password123 (General Med)');
  console.log('• Patient: alex.johnson@example.com / password123');
  console.log('• Patient: sophia.patel@example.com / password123');
  console.log('• Patient: james.wilson@example.com / password123');
  console.log('==============================================');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
