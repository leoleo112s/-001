import { CategoryType, Station } from './types';

// Helper to generate random coordinates around a center point (e.g., a city center)
const CENTER_LAT = 30.6586;
const CENTER_LNG = 104.0648;

const generateStations = (): Station[] => {
  const stations: Station[] = [];
  const categories = Object.values(CategoryType);
  
  categories.forEach((cat, idx) => {
    // Generate 5-8 stations per category
    const count = 5 + Math.floor(Math.random() * 4); 
    for (let i = 0; i < count; i++) {
      const latOffset = (Math.random() - 0.5) * 0.05;
      const lngOffset = (Math.random() - 0.5) * 0.05;
      const lat = CENTER_LAT + latOffset;
      const lng = CENTER_LNG + lngOffset;
      
      // Simple distance calc (Euclidean approximation for small area)
      const dist = Math.sqrt(Math.pow(latOffset * 111, 2) + Math.pow(lngOffset * 111, 2));

      // Random hours
      const startHour = 8 + Math.floor(Math.random() * 2); // 8 or 9
      const endHour = 17 + Math.floor(Math.random() * 2); // 17 or 18
      const hours = `周一至周五 0${startHour}:00-${endHour}:00`;

      stations.push({
        id: `${idx}-${i}`,
        name: `${cat} - 第${i + 1}服务点`,
        category: cat,
        address: `政务区平安大道${100 + i * 20}号`,
        image: `https://picsum.photos/seed/${idx}${i}/200/200`,
        distance: Number(dist.toFixed(2)),
        contactName: `张科长`,
        phone: `028-8${Math.floor(Math.random() * 10000000)}`,
        openHours: hours,
        lat,
        lng,
      });
    }
  });
  
  return stations.sort((a, b) => a.distance - b.distance);
};

export const MOCK_STATIONS = generateStations();

export const CATEGORY_ICONS: Record<CategoryType, string> = {
  [CategoryType.Center]: 'Building2',
  [CategoryType.MediationRoom]: 'Handshake',
  [CategoryType.LawFirm]: 'Scale',
  [CategoryType.MediationCommittee]: 'Users',
  [CategoryType.JusticeBureau]: 'Gavel',
  [CategoryType.JudicialInstitute]: 'Library',
  [CategoryType.Court]: 'Landmark',
  [CategoryType.Tribunal]: 'Hammer',
  [CategoryType.PublicSecurity]: 'Shield',
  [CategoryType.PoliceStation]: 'Siren',
  [CategoryType.PoliceOffice]: 'ShieldCheck',
  [CategoryType.MediationAssoc]: 'HeartHandshake',
};

export const CATEGORY_COLORS: Record<CategoryType, string> = {
  [CategoryType.Center]: 'bg-blue-500',
  [CategoryType.MediationRoom]: 'bg-green-500',
  [CategoryType.LawFirm]: 'bg-indigo-500',
  [CategoryType.MediationCommittee]: 'bg-orange-500',
  [CategoryType.JusticeBureau]: 'bg-red-500',
  [CategoryType.JudicialInstitute]: 'bg-teal-500',
  [CategoryType.Court]: 'bg-purple-500',
  [CategoryType.Tribunal]: 'bg-pink-500',
  [CategoryType.PublicSecurity]: 'bg-sky-600',
  [CategoryType.PoliceStation]: 'bg-cyan-600',
  [CategoryType.PoliceOffice]: 'bg-blue-600',
  [CategoryType.MediationAssoc]: 'bg-rose-500',
};