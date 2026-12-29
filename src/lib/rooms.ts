interface Room {
  id: string;
  name: string;
  type: string;
  gridArea: string;
}

interface Floor {
  id: number;
  name: string;
  rooms: Room[];
}

export const floors: Floor[] = [
  {
    id: 1,
    name: 'Ground Floor',
    rooms: [
      { id: 'G-101', name: 'Main Hall', type: 'hall', gridArea: '1 / 1 / 3 / 3' },
      { id: 'G-102', name: 'Cafeteria', type: 'food', gridArea: '1 / 3 / 2 / 5' },
      { id: 'G-103', name: 'Restrooms', type: 'utility', gridArea: '2 / 3 / 3 / 4' },
      { id: 'G-104', name: 'Admin Office', type: 'office', gridArea: '2 / 4 / 3 / 5' },
      { id: 'G-105', name: 'Library', type: 'study', gridArea: '3 / 1 / 5 / 5' },
    ]
  },
  {
    id: 2,
    name: 'First Floor',
    rooms: [
      { id: 'F-201', name: 'Computer Lab A', type: 'lab', gridArea: '1 / 1 / 2 / 3' },
      { id: 'F-202', name: 'Server Room', type: 'utility', gridArea: '1 / 3 / 2 / 4' },
      { id: 'F-203', name: 'Staff Lounge', type: 'office', gridArea: '1 / 4 / 2 / 5' },
      { id: 'F-204', name: 'Lecture Room 1', type: 'hall', gridArea: '2 / 1 / 5 / 3' },
      { id: 'F-205', name: 'Lecture Room 2', type: 'hall', gridArea: '2 / 3 / 5 / 5' },
    ]
  }
];

export const roomIds = new Set(floors.flatMap(floor => floor.rooms.map(room => room.id)));
