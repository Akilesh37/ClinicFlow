const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkRecentAppointments() {
  const apts = await prisma.appointment.findMany({
    take: 5,
    orderBy: { createdAt: 'desc' },
    include: { patient: true, doctor: true },
  });

  console.log('--- RECENT APPOINTMENTS ---');
  apts.forEach((a) => {
    console.log(`Apt #: ${a.appointmentNumber}`);
    console.log(`Patient Name: ${a.patient.name}`);
    console.log(`Patient Email: ${a.patient.email}`);
    console.log(`Doctor: ${a.doctor.name}`);
    console.log(`Created At: ${a.createdAt}`);
    console.log('---------------------------');
  });

  await prisma.$disconnect();
}

checkRecentAppointments();
