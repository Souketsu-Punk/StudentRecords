import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from './firebase';

const studentsRef = collection(db, 'students');

export default function App() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedId, setSelectedId] = useState(null); // record chosen via Find or by tapping a card
  const [regNo, setRegNo] = useState('');
  const [name, setName] = useState('');
  const [course, setCourse] = useState('');
  const [year, setYear] = useState('');

  // Live subscription: the list updates whenever the database changes.
  useEffect(() => {
    const q = query(studentsRef, orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setStudents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err.message);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  const resetForm = () => {
    setSelectedId(null);
    setRegNo('');
    setName('');
    setCourse('');
    setYear('');
  };

  const fillForm = (s) => {
    setSelectedId(s.id);
    setRegNo(s.regNo);
    setName(s.name);
    setCourse(s.course);
    setYear(String(s.year));
  };

  // Validates the form. Returns the clean data, or null after showing an alert.
  const readForm = () => {
    const data = {
      regNo: regNo.trim(),
      name: name.trim(),
      course: course.trim(),
      year: year.trim(),
    };
    if (!data.regNo || !data.name || !data.course || !data.year) {
      Alert.alert('Missing info', 'All fields are required.');
      return null;
    }
    // Year of study: whole number from 1 to 6.
    if (!/^\d+$/.test(data.year) || Number(data.year) < 1 || Number(data.year) > 6) {
      Alert.alert('Bad year', 'Year must be a whole number from 1 to 6.');
      return null;
    }
    return { ...data, year: Number(data.year) };
  };

  const regNoTaken = (reg, exceptId) =>
    students.some((s) => s.regNo.toLowerCase() === reg.toLowerCase() && s.id !== exceptId);

  const addStudent = async () => {
    const data = readForm();
    if (!data) return;
    if (regNoTaken(data.regNo, null)) {
      Alert.alert('Duplicate', 'A student with that registration number already exists.');
      return;
    }
    try {
      await addDoc(studentsRef, { ...data, createdAt: serverTimestamp() });
      resetForm();
    } catch (e) {
      Alert.alert('Could not add', e.message);
    }
  };

  // Find by registration number (or by name if the reg number box is empty).
  const findStudent = () => {
    const reg = regNo.trim().toLowerCase();
    const nm = name.trim().toLowerCase();
    if (!reg && !nm) {
      Alert.alert('Find', 'Type a registration number (or a name) to search for.');
      return;
    }
    const match = reg
      ? students.find((s) => s.regNo.toLowerCase() === reg)
      : students.find((s) => s.name.toLowerCase().includes(nm));
    if (!match) {
      Alert.alert('Not found', 'No matching student record.');
      return;
    }
    fillForm(match);
  };

  const updateStudent = async () => {
    if (!selectedId) {
      Alert.alert('Update', 'Find a student (or tap a record) first, then edit the fields and press Update.');
      return;
    }
    const data = readForm();
    if (!data) return;
    if (regNoTaken(data.regNo, selectedId)) {
      Alert.alert('Duplicate', 'Another student already has that registration number.');
      return;
    }
    try {
      await updateDoc(doc(db, 'students', selectedId), data);
      resetForm();
    } catch (e) {
      Alert.alert('Could not update', e.message);
    }
  };

  const deleteStudent = () => {
    if (!selectedId) {
      Alert.alert('Delete', 'Find a student (or tap a record) first, then press Delete.');
      return;
    }
    Alert.alert('Delete record?', `${name} (${regNo}) will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDoc(doc(db, 'students', selectedId));
            resetForm();
          } catch (e) {
            Alert.alert('Could not delete', e.message);
          }
        },
      },
    ]);
  };

  const hasRecords = students.length > 0;

  const header = (
    <View>
      <Text style={styles.heading}>Student Records</Text>

      { }/*      <Text style={styles.sub}>
        {students.length} {students.length === 1 ? 'student' : 'students'} enrolled
      </Text>
      <TextInput style={styles.input} placeholder="Registration no." placeholderTextColor={GREY} value={regNo} onChangeText={setRegNo} autoCapitalize="characters" />
      <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={GREY} value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Course" placeholderTextColor={GREY} value={course} onChangeText={setCourse} />
      <TextInput style={styles.input} placeholder="Year (1-4)" placeholderTextColor={GREY} value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={1} />

      <View style={styles.buttons}>
        <OvalButton label="Add student" onPress={addStudent} />
        {hasRecords && <OvalButton label="Find" onPress={findStudent} />}
        {hasRecords && <OvalButton label="Update" onPress={updateStudent} />}
        {hasRecords && <OvalButton label="Delete" onPress={deleteStudent} />}
      </View>

      {selectedId && (
        <TouchableOpacity onPress={resetForm}>
          <Text style={styles.clear}>Selected record loaded. Tap here to clear the form.</Text>
        </TouchableOpacity>
      )}
      {error && <Text style={styles.error}>Firestore error: {error}</Text>}
      {loading && <ActivityIndicator style={{ marginVertical: 20 }} color={PURPLE} />}
    </View>
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#000" />
      <FlatList
        data={students}
        keyExtractor={(s) => s.id}
        ListHeaderComponent={header}
        ListEmptyComponent={
          !loading && !error ? <Text style={styles.empty}>No students yet. Add the first one above.</Text> : null
        }
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.record, item.id === selectedId && styles.recordSelected]}
            onPress={() => fillForm(item)}
          >
            <Text style={styles.name}>{item.regNo} : {item.name}</Text>
            <Text style={styles.meta}>{item.course} : Year {item.year}</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

function OvalButton({ label, onPress }) {
  return (
    <TouchableOpacity style={styles.oval} onPress={onPress}>
      <Text style={styles.ovalText}>{label}</Text>
    </TouchableOpacity>
  );
}

const PURPLE = '#B026FF';
const GREY = '#8c8c8c';

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000', paddingTop: StatusBar.currentHeight || 40 },
  heading: { fontSize: 28, fontWeight: '700', color: '#fff' },
  sub: { color: '#fff', marginTop: 2, marginBottom: 16 },
  input: { color: '#fff', borderBottomWidth: 1, borderColor: '#fff', paddingVertical: 8, marginBottom: 12, fontSize: 16 },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6, marginBottom: 12 },
  oval: {
    backgroundColor: PURPLE,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 22,
    marginRight: 8,
    marginBottom: 8,
  },
  ovalText: { color: '#000', fontWeight: '700', fontSize: 15 },
  clear: { color: '#fff', textDecorationLine: 'underline', marginBottom: 12 },
  record: { borderWidth: 1, borderColor: '#fff', padding: 12, marginBottom: 10 },
  recordSelected: { borderColor: PURPLE, borderWidth: 2 },
  name: { color: '#fff', fontSize: 17, fontWeight: '700' },
  meta: { color: '#fff', marginTop: 2 },
  empty: { color: '#fff', textAlign: 'center', marginTop: 20 },
  error: { color: '#fff', marginBottom: 10 },
});
