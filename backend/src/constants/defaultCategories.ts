import { CategoryScope, Prisma } from '@prisma/client';

export interface CategoryFieldDefinition {
  key: string;
  label: string;
  type: 'text' | 'number' | 'phone' | 'date';
  required?: boolean;
  placeholder?: string;
}

export interface DefaultCategoryTemplate {
  name: string;
  nameGu?: string;
  scope: CategoryScope;
  icon: string;
  color: string;
  sortOrder: number;
  fieldSchema?: CategoryFieldDefinition[];
  subcategories?: Array<{
    name: string;
    nameGu?: string;
    icon: string;
    color: string;
    sortOrder: number;
    fieldSchema?: CategoryFieldDefinition[];
  }>;
}

export const DEFAULT_CATEGORY_TEMPLATES: DefaultCategoryTemplate[] = [
  {
    name: 'Recharge & Bills',
    nameGu: 'રિચાર્જ અને બિલ',
    scope: CategoryScope.BOTH,
    icon: 'cellphone-wireless',
    color: '#0284C7',
    sortOrder: 1,
    fieldSchema: [
      { key: 'provider', label: 'Operator / Provider', type: 'text', placeholder: 'e.g. Jio / Torrent Power' },
      { key: 'consumerNumber', label: 'Account / Consumer No.', type: 'text', placeholder: 'Optional' },
    ],
    subcategories: [
      {
        name: 'Phone Recharge',
        nameGu: 'મોબાઈલ રિચાર્જ',
        icon: 'cellphone',
        color: '#2563EB',
        sortOrder: 1,
        fieldSchema: [
          { key: 'phoneNumber', label: 'Phone Number Recharged', type: 'phone', placeholder: '10-digit number' },
          { key: 'validityDays', label: 'Validity (Days)', type: 'number', placeholder: 'e.g. 84' },
          { key: 'operator', label: 'Operator / Plan', type: 'text', placeholder: 'e.g. Jio ₹666' },
        ],
      },
      {
        name: 'Electricity Bill',
        nameGu: 'વીજળી બિલ',
        icon: 'flash',
        color: '#CA8A04',
        sortOrder: 2,
        fieldSchema: [
          { key: 'consumerNumber', label: 'Consumer / Meter Number', type: 'text', placeholder: 'Consumer ID' },
          { key: 'billingMonth', label: 'Billing Month', type: 'text', placeholder: 'e.g. Nov-Dec' },
        ],
      },
      {
        name: 'Gas Bill / Cylinder',
        nameGu: 'ગેસ બિલ / સિલિન્ડર',
        icon: 'fire',
        color: '#DC2626',
        sortOrder: 3,
        fieldSchema: [
          { key: 'consumerNumber', label: 'Gas Consumer / Booking No.', type: 'text', placeholder: 'Optional' },
          { key: 'provider', label: 'Gas Provider', type: 'text', placeholder: 'e.g. Adani / Indane' },
        ],
      },
      {
        name: 'TV / DTH Recharge',
        nameGu: 'ટીવી / DTH રિચાર્જ',
        icon: 'television',
        color: '#7C3AED',
        sortOrder: 4,
        fieldSchema: [
          { key: 'subscriberId', label: 'Subscriber / DTH ID', type: 'text', placeholder: 'Optional' },
          { key: 'validityDays', label: 'Validity (Days)', type: 'number', placeholder: 'e.g. 30' },
        ],
      },
      {
        name: 'Water Bill',
        nameGu: 'પાણી બિલ',
        icon: 'water',
        color: '#0EA5E9',
        sortOrder: 5,
        fieldSchema: [
          { key: 'connectionNumber', label: 'Connection Number', type: 'text', placeholder: 'Optional' },
          { key: 'billingPeriod', label: 'Billing Period', type: 'text', placeholder: 'Optional' },
        ],
      },
      {
        name: 'Internet / WiFi',
        nameGu: 'ઈન્ટરનેટ / WiFi',
        icon: 'wifi',
        color: '#4F46E5',
        sortOrder: 6,
        fieldSchema: [
          { key: 'provider', label: 'ISP / Plan Name', type: 'text', placeholder: 'e.g. JioFiber / Airtel' },
          { key: 'validityDays', label: 'Validity (Days)', type: 'number', placeholder: 'e.g. 30' },
        ],
      },
    ],
  },
  {
    name: 'Food & Groceries',
    nameGu: 'ખોરાક અને કરિયાણું',
    scope: CategoryScope.BOTH,
    icon: 'food',
    color: '#0D9488',
    sortOrder: 2,
    fieldSchema: [
      { key: 'vendor', label: 'Shop / Place', type: 'text', placeholder: 'Optional' },
      { key: 'items', label: 'Items Summary', type: 'text', placeholder: 'Optional' },
    ],
    subcategories: [
      {
        name: 'Nasto (Snacks)',
        nameGu: 'નાસ્તો',
        icon: 'food-croissant',
        color: '#EA580C',
        sortOrder: 1,
        fieldSchema: [{ key: 'place', label: 'Shop / Stall Name', type: 'text', placeholder: 'Optional' }],
      },
      {
        name: 'Breakfast',
        nameGu: 'સવારનો નાસ્તો',
        icon: 'coffee',
        color: '#D97706',
        sortOrder: 2,
        fieldSchema: [{ key: 'place', label: 'Place / Hotel', type: 'text', placeholder: 'Optional' }],
      },
      {
        name: 'Lunch',
        nameGu: 'બપોરનું ભોજન',
        icon: 'silverware-fork-knife',
        color: '#059669',
        sortOrder: 3,
        fieldSchema: [{ key: 'place', label: 'Restaurant / Tiffin', type: 'text', placeholder: 'Optional' }],
      },
      {
        name: 'Dinner',
        nameGu: 'રાત્રિભોજન',
        icon: 'food-turkey',
        color: '#7C3AED',
        sortOrder: 4,
        fieldSchema: [{ key: 'place', label: 'Restaurant / Order', type: 'text', placeholder: 'Optional' }],
      },
      {
        name: 'Vegetables & Fruits',
        nameGu: 'શાકભાજી અને ફળ',
        icon: 'carrot',
        color: '#16A34A',
        sortOrder: 5,
        fieldSchema: [{ key: 'items', label: 'Items Bought', type: 'text', placeholder: 'e.g. Tomatoes, Potatoes' }],
      },
      {
        name: 'Groceries',
        nameGu: 'કરિયાણું',
        icon: 'cart',
        color: '#0D9488',
        sortOrder: 6,
        fieldSchema: [{ key: 'store', label: 'Store / Kirana Name', type: 'text', placeholder: 'Optional' }],
      },
      {
        name: 'Dmart',
        nameGu: 'ડી-માર્ટ',
        icon: 'storefront',
        color: '#15803D',
        sortOrder: 7,
        fieldSchema: [
          { key: 'branch', label: 'Dmart Branch', type: 'text', placeholder: 'Optional' },
          { key: 'billNumber', label: 'Bill No.', type: 'text', placeholder: 'Optional' },
        ],
      },
    ],
  },
  {
    name: 'Petrol / Fuel',
    nameGu: 'પેટ્રોલ / ઈંધણ',
    scope: CategoryScope.BOTH,
    icon: 'gas-station',
    color: '#EA580C',
    sortOrder: 3,
    fieldSchema: [
      { key: 'vehicle', label: 'Vehicle Name / No.', type: 'text', placeholder: 'Optional' },
      { key: 'litres', label: 'Litres', type: 'number', placeholder: 'Optional' },
    ],
    subcategories: [
      {
        name: 'Car',
        nameGu: 'કાર પેટ્રોલ/CNG',
        icon: 'car',
        color: '#EA580C',
        sortOrder: 1,
        fieldSchema: [
          { key: 'vehicleNumber', label: 'Car Name / Number', type: 'text', placeholder: 'e.g. GJ01...' },
          { key: 'litres', label: 'Litres / Kg', type: 'number', placeholder: 'Optional' },
          { key: 'odometerKm', label: 'Odometer (km)', type: 'number', placeholder: 'Optional' },
        ],
      },
      {
        name: 'Two Wheeler',
        nameGu: 'ટુ-વ્હીલર પેટ્રોલ',
        icon: 'motorbike',
        color: '#F59E0B',
        sortOrder: 2,
        fieldSchema: [
          { key: 'vehicleNumber', label: 'Bike / Scooter Name', type: 'text', placeholder: 'e.g. Activa' },
          { key: 'litres', label: 'Litres', type: 'number', placeholder: 'Optional' },
        ],
      },
    ],
  },
  {
    name: 'Pocket Money',
    nameGu: 'પોકેટ મની',
    scope: CategoryScope.BOTH,
    icon: 'wallet',
    color: '#8B5CF6',
    sortOrder: 4,
    fieldSchema: [
      { key: 'givenTo', label: 'Given To (Member / Person)', type: 'text', placeholder: 'Optional' },
      { key: 'period', label: 'Week / Month', type: 'text', placeholder: 'Optional' },
    ],
  },
  {
    name: 'Balance Transfer',
    nameGu: 'બેલેન્સ ટ્રાન્સફર',
    scope: CategoryScope.BOTH,
    icon: 'bank-transfer',
    color: '#0284C7',
    sortOrder: 5,
    fieldSchema: [
      { key: 'recipient', label: 'Recipient / Target Account', type: 'text', placeholder: 'Optional' },
      { key: 'referenceId', label: 'UTR / Reference ID', type: 'text', placeholder: 'Optional' },
    ],
  },
  {
    name: 'Online Order / Product',
    nameGu: 'ઓનલાઈન ઓર્ડર / ખરીદી',
    scope: CategoryScope.BOTH,
    icon: 'package-variant-closed',
    color: '#DB2777',
    sortOrder: 6,
    fieldSchema: [
      { key: 'platform', label: 'Platform (Amazon / Flipkart / etc.)', type: 'text', placeholder: 'e.g. Amazon' },
      { key: 'productName', label: 'Product Name', type: 'text', placeholder: 'What was ordered?' },
      { key: 'orderId', label: 'Order ID', type: 'text', placeholder: 'Optional' },
    ],
  },
  {
    name: 'Medical & Healthcare',
    nameGu: 'તબીબી અને દવા',
    scope: CategoryScope.BOTH,
    icon: 'medical-bag',
    color: '#E11D48',
    sortOrder: 7,
    fieldSchema: [
      { key: 'patientName', label: 'Patient Name', type: 'text', placeholder: 'Optional' },
      { key: 'doctorOrPharmacy', label: 'Doctor / Medical Store', type: 'text', placeholder: 'Optional' },
    ],
  },
  {
    name: 'House Maintenance',
    nameGu: 'ઘર સમારકામ',
    scope: CategoryScope.HOME,
    icon: 'home-repair-service',
    color: '#6366F1',
    sortOrder: 8,
    fieldSchema: [
      { key: 'technicianName', label: 'Technician / Worker Name', type: 'text', placeholder: 'Optional' },
      { key: 'workDone', label: 'Work Details', type: 'text', placeholder: 'Optional' },
    ],
  },
  {
    name: 'Transportation & Travel',
    nameGu: 'મુસાફરી અને ભાડું',
    scope: CategoryScope.BOTH,
    icon: 'bus',
    color: '#2563EB',
    sortOrder: 9,
    fieldSchema: [
      { key: 'route', label: 'From → To', type: 'text', placeholder: 'Optional' },
      { key: 'mode', label: 'Auto / Cab / Bus / Train', type: 'text', placeholder: 'Optional' },
    ],
  },
  {
    name: 'Shopping & Clothing',
    nameGu: 'ખરીદી અને કપડાં',
    scope: CategoryScope.BOTH,
    icon: 'shopping',
    color: '#059669',
    sortOrder: 10,
    fieldSchema: [
      { key: 'store', label: 'Shop / Brand', type: 'text', placeholder: 'Optional' },
    ],
  },
  {
    name: 'Miscellaneous / Other',
    nameGu: 'અન્ય ખર્ચ',
    scope: CategoryScope.BOTH,
    icon: 'dots-horizontal-circle',
    color: '#64748B',
    sortOrder: 99,
    fieldSchema: [],
  },
];

export async function provisionDefaultCategoriesForHousehold(
  tx: Prisma.TransactionClient,
  householdId: number,
): Promise<void> {
  const existingCount = await tx.expenseCategory.count({ where: { householdId } });
  if (existingCount > 0) return;

  const createdParents = await tx.expenseCategory.createManyAndReturn({
    data: DEFAULT_CATEGORY_TEMPLATES.map((tpl) => ({
      householdId,
      parentId: null,
      name: tpl.name,
      nameGu: tpl.nameGu ?? null,
      scope: tpl.scope,
      icon: tpl.icon,
      color: tpl.color,
      sortOrder: tpl.sortOrder,
      fieldSchema: (tpl.fieldSchema ?? []) as unknown as Prisma.InputJsonValue,
      isSystem: true,
    })),
  });

  const parentIdByName = new Map(createdParents.map((p) => [p.name, p.id]));
  const subRows = DEFAULT_CATEGORY_TEMPLATES.flatMap((tpl) => {
    const parentId = parentIdByName.get(tpl.name);
    if (!parentId || !tpl.subcategories?.length) return [];
    return tpl.subcategories.map((sub) => ({
      householdId,
      parentId,
      name: sub.name,
      nameGu: sub.nameGu ?? null,
      scope: tpl.scope,
      icon: sub.icon,
      color: sub.color,
      sortOrder: sub.sortOrder,
      fieldSchema: (sub.fieldSchema ?? []) as unknown as Prisma.InputJsonValue,
      isSystem: true,
    }));
  });

  if (subRows.length > 0) {
    await tx.expenseCategory.createMany({ data: subRows });
  }
}
