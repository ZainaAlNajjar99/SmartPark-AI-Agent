export const locations = [
  {
    id: "moe", name: "مول مصر", nameEn: "Mall of Egypt", city: "6 أكتوبر", area: "طريق الواحات", type: "مول تجاري",
    spaces: 2450, available: 684, occupied: 1766, floors: ["B2", "B1", "G", "P1"], price: 25, distance: "12 دقيقة", rating: 4.8,
    image: "https://images.pexels.com/photos/19622137/pexels-photo-19622137.jpeg?auto=compress&cs=tinysrgb&w=1400",
    parkingImage: "https://images.pexels.com/photos/36335953/pexels-photo-36335953.jpeg?auto=compress&cs=tinysrgb&w=1400",
    tags: ["مواقف مغطاة", "شحن كهربائي", "حجز مسبق"], featured: true, address: "طريق الواحات، مدينة 6 أكتوبر"
  },
  {
    id: "moa", name: "مول العرب", nameEn: "Mall of Arabia", city: "6 أكتوبر", area: "ميدان جهينة", type: "مول تجاري",
    spaces: 3100, available: 912, occupied: 2188, floors: ["B1", "G", "P1", "P2"], price: 20, distance: "18 دقيقة", rating: 4.7,
    image: "https://images.pexels.com/photos/15110331/pexels-photo-15110331.jpeg?auto=compress&cs=tinysrgb&w=1400",
    parkingImage: "https://images.pexels.com/photos/7980873/pexels-photo-7980873.jpeg?auto=compress&cs=tinysrgb&w=1400",
    tags: ["مواقف عائلية", "مداخل متعددة", "حجز مسبق"], featured: true, address: "ميدان جهينة، مدينة 6 أكتوبر"
  },
  {
    id: "cfc", name: "كايرو فستيفال سيتي", nameEn: "Cairo Festival City", city: "القاهرة الجديدة", area: "التجمع الخامس", type: "مول تجاري",
    spaces: 2800, available: 532, occupied: 2268, floors: ["B2", "B1", "G"], price: 30, distance: "22 دقيقة", rating: 4.9,
    image: "https://images.pexels.com/photos/19622137/pexels-photo-19622137.jpeg?auto=compress&cs=tinysrgb&w=1400",
    parkingImage: "https://images.pexels.com/photos/36335953/pexels-photo-36335953.jpeg?auto=compress&cs=tinysrgb&w=1400",
    tags: ["Valet", "مواقف مغطاة", "شحن كهربائي"], featured: true, address: "شارع التسعين، القاهرة الجديدة"
  },
  {
    id: "stars", name: "سيتي ستارز", nameEn: "City Stars", city: "مدينة نصر", area: "شارع عمر بن الخطاب", type: "مول تجاري",
    spaces: 1900, available: 421, occupied: 1479, floors: ["B2", "B1", "G"], price: 25, distance: "16 دقيقة", rating: 4.6,
    image: "https://images.pexels.com/photos/15110331/pexels-photo-15110331.jpeg?auto=compress&cs=tinysrgb&w=1400",
    parkingImage: "https://images.pexels.com/photos/7980873/pexels-photo-7980873.jpeg?auto=compress&cs=tinysrgb&w=1400",
    tags: ["مواقف متعددة الطوابق", "حجز مسبق"], featured: false, address: "شارع عمر بن الخطاب، مدينة نصر"
  },
  {
    id: "almaza", name: "سيتي سنتر ألماظة", nameEn: "City Centre Almaza", city: "مصر الجديدة", area: "طريق السويس", type: "مول تجاري",
    spaces: 1550, available: 375, occupied: 1175, floors: ["B1", "G", "P1"], price: 20, distance: "19 دقيقة", rating: 4.5,
    image: "https://images.pexels.com/photos/19622137/pexels-photo-19622137.jpeg?auto=compress&cs=tinysrgb&w=1400",
    parkingImage: "https://images.pexels.com/photos/36335953/pexels-photo-36335953.jpeg?auto=compress&cs=tinysrgb&w=1400",
    tags: ["مواقف عائلية", "مداخل متعددة"], featured: false, address: "طريق السويس، مصر الجديدة"
  },
  {
    id: "airport", name: "مطار القاهرة الدولي", nameEn: "Cairo International Airport", city: "القاهرة", area: "مطار القاهرة", type: "مطار",
    spaces: 4200, available: 1060, occupied: 3140, floors: ["P1", "P2", "P3", "P4"], price: 40, distance: "28 دقيقة", rating: 4.7,
    image: "https://images.pexels.com/photos/19622137/pexels-photo-19622137.jpeg?auto=compress&cs=tinysrgb&w=1400",
    parkingImage: "https://images.pexels.com/photos/36335953/pexels-photo-36335953.jpeg?auto=compress&cs=tinysrgb&w=1400",
    tags: ["طويل الأمد", "قصير الأمد", "مواقف مغطاة"], featured: true, address: "مطار القاهرة الدولي"
  },
  {
    id: "auc", name: "الجامعة الأمريكية بالقاهرة", nameEn: "AUC New Cairo", city: "القاهرة الجديدة", area: "شارع الجامعة", type: "جامعة",
    spaces: 980, available: 246, occupied: 734, floors: ["G", "P1"], price: 15, distance: "25 دقيقة", rating: 4.6,
    image: "https://images.pexels.com/photos/15110331/pexels-photo-15110331.jpeg?auto=compress&cs=tinysrgb&w=1400",
    parkingImage: "https://images.pexels.com/photos/7980873/pexels-photo-7980873.jpeg?auto=compress&cs=tinysrgb&w=1400",
    tags: ["مواقف طلاب", "مواقف زوار"], featured: false, address: "شارع الجامعة، التجمع الخامس"
  },
  {
    id: "hospital", name: "مستشفى السلام الدولي", nameEn: "As-Salam International Hospital", city: "المعادي", area: "كورنيش المعادي", type: "مستشفى",
    spaces: 430, available: 118, occupied: 312, floors: ["B1", "G"], price: 15, distance: "14 دقيقة", rating: 4.4,
    image: "https://images.pexels.com/photos/15110331/pexels-photo-15110331.jpeg?auto=compress&cs=tinysrgb&w=1400",
    parkingImage: "https://images.pexels.com/photos/36335953/pexels-photo-36335953.jpeg?auto=compress&cs=tinysrgb&w=1400",
    tags: ["مواقف ذوي الإعاقة", "مواقف زوار"], featured: false, address: "كورنيش المعادي، القاهرة"
  }
];

export const formatNumber = (value) => new Intl.NumberFormat("ar-EG").format(value);

export function createFloorSlots(locationId, floor) {
  const seed = [...locationId].reduce((sum, char) => sum + char.charCodeAt(0), 0) + floor.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return Array.from({ length: 72 }, (_, index) => {
    const code = (seed * 13 + index * 17 + (index % 7) * 11) % 100;
    const status = code < 57 ? "available" : code < 88 ? "occupied" : "reserved";
    const row = Math.floor(index / 8);
    const zone = row < 3 ? "A" : row < 6 ? "B" : "C";
    return { id: `${zone}-${String(index + 1).padStart(3, "0")}`, status, zone, row: row + 1, number: (index % 8) + 1 };
  });
}
