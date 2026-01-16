export enum CategoryType {
  Center = '综治中心',
  MediationRoom = '调解室',
  LawFirm = '律师事务所',
  MediationCommittee = '调解委员会',
  JusticeBureau = '司法局',
  JudicialInstitute = '司法所',
  Court = '法院',
  Tribunal = '法庭',
  PublicSecurity = '公安局',
  PoliceStation = '派出所',
  PoliceOffice = '警务室',
  MediationAssoc = '调解协会',
}

export interface Station {
  id: string;
  name: string;
  category: CategoryType;
  address: string;
  image: string;
  distance: number; // in km
  contactName: string;
  phone: string;
  openHours: string; // New field
  lat: number;
  lng: number;
}

export interface Coordinates {
  lat: number;
  lng: number;
}