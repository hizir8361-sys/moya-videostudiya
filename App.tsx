import AsyncStorage from "@react-native-async-storage/async-storage";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Booking = {
  id: string;
  client: string;
  event: string;
  date: string;
  place: string;
  price: number;
  deposit: number;
};

const STORAGE_KEY = "moya-videostudiya-bookings-v1";
const GOLD = "#D8B46A";
const BACKGROUND = "#101010";
const PANEL = "#1B1B1B";
const MUTED = "#9B9B9B";

const today = new Date();
const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const money = (value: number) =>
  new Intl.NumberFormat("ru-RU").format(value) + " ₽";

export default function App() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedDate, setSelectedDate] = useState(toDateKey(today));
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));
  const [modalVisible, setModalVisible] = useState(false);
  const [client, setClient] = useState("");
  const [event, setEvent] = useState("Свадьба");
  const [date, setDate] = useState(toDateKey(today));
  const [place, setPlace] = useState("");
  const [price, setPrice] = useState("");
  const [deposit, setDeposit] = useState("");

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        if (saved) setBookings(JSON.parse(saved) as Booking[]);
      })
      .catch(() => Alert.alert("Ошибка", "Не удалось загрузить сохранённые заказы."));
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(bookings)).catch(() =>
      Alert.alert("Ошибка", "Не удалось сохранить заказы.")
    );
  }, [bookings]);

  const monthLabel = month.toLocaleDateString("ru-RU", {
    month: "long",
    year: "numeric",
  });

  const calendarDays = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const mondayOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [
      ...Array(mondayOffset).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
    ];
  }, [month]);

  const selectedBookings = bookings.filter((item) => item.date === selectedDate);
  const totalRevenue = bookings.reduce((sum, item) => sum + item.price, 0);
  const totalDeposit = bookings.reduce((sum, item) => sum + item.deposit, 0);

  const openNewBooking = () => {
    setClient("");
    setEvent("Свадьба");
    setDate(selectedDate);
    setPlace("");
    setPrice("");
    setDeposit("");
    setModalVisible(true);
  };

  const saveBooking = () => {
    const cleanClient = client.trim();
    if (!cleanClient) {
      Alert.alert("Заполни имя", "Укажи имя клиента.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      Alert.alert("Проверь дату", "Используй формат ГГГГ-ММ-ДД, например 2026-08-12.");
      return;
    }
    const newBooking: Booking = {
      id: Date.now().toString(),
      client: cleanClient,
      event: event.trim() || "Мероприятие",
      date,
      place: place.trim(),
      price: Math.max(0, Number(price) || 0),
      deposit: Math.max(0, Number(deposit) || 0),
    };
    setBookings((current) => [...current, newBooking].sort((a, b) => a.date.localeCompare(b.date)));
    setSelectedDate(date);
    setMonth(new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, 1));
    setModalVisible(false);
  };

  const deleteBooking = (booking: Booking) => {
    Alert.alert("Удалить заказ?", `Заказ клиента «${booking.client}» будет удалён.`, [
      { text: "Отмена", style: "cancel" },
      {
        text: "Удалить",
        style: "destructive",
        onPress: () => setBookings((current) => current.filter((item) => item.id !== booking.id)),
      },
    ]);
  };

  const changeMonth = (step: number) => {
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + step, 1));
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>WEDDING VIDEO · STUDIO</Text>
            <Text style={styles.title}>Моя видеостудия</Text>
          </View>
          <View style={styles.logo}><Text style={styles.logoText}>MV</Text></View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>ВСЕГО ЗАКАЗОВ</Text>
            <Text style={styles.statValue}>{bookings.length}</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statLabel}>ОБЩАЯ СУММА</Text>
            <Text style={styles.statValueSmall}>{money(totalRevenue)}</Text>
          </View>
        </View>
        <View style={styles.depositLine}>
          <Text style={styles.muted}>Получено предоплат</Text>
          <Text style={styles.goldText}>{money(totalDeposit)}</Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Календарь</Text>
          <TouchableOpacity onPress={() => { setSelectedDate(toDateKey(today)); setMonth(new Date(today.getFullYear(), today.getMonth(), 1)); }}>
            <Text style={styles.todayLink}>Сегодня</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.calendar}>
          <View style={styles.monthRow}>
            <TouchableOpacity style={styles.arrow} onPress={() => changeMonth(-1)}><Text style={styles.arrowText}>‹</Text></TouchableOpacity>
            <Text style={styles.monthText}>{monthLabel}</Text>
            <TouchableOpacity style={styles.arrow} onPress={() => changeMonth(1)}><Text style={styles.arrowText}>›</Text></TouchableOpacity>
          </View>
          <View style={styles.weekRow}>
            {["ПН", "ВТ", "СР", "ЧТ", "ПТ", "СБ", "ВС"].map((day) => <Text key={day} style={styles.weekDay}>{day}</Text>)}
          </View>
          <View style={styles.daysGrid}>
            {calendarDays.map((day, index) => {
              if (!day) return <View key={`empty-${index}`} style={styles.dayCell} />;
              const key = toDateKey(new Date(month.getFullYear(), month.getMonth(), day));
              const hasBooking = bookings.some((item) => item.date === key);
              const isSelected = selectedDate === key;
              const isToday = key === toDateKey(today);
              return (
                <TouchableOpacity key={key} style={[styles.dayCell, isSelected && styles.selectedDay]} onPress={() => setSelectedDate(key)}>
                  <Text style={[styles.dayText, isSelected && styles.selectedDayText, isToday && !isSelected && styles.todayText]}>{day}</Text>
                  {hasBooking && <View style={[styles.dot, isSelected && styles.selectedDot]} />}
                </TouchableOpacity>
              );
            })}
          </View>
          <View style={styles.legend}><View style={styles.dot} /><Text style={styles.muted}>Есть заказ</Text></View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Заказы на дату</Text>
            <Text style={styles.muted}>{new Date(selectedDate + "T12:00:00").toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })}</Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={openNewBooking}><Text style={styles.addButtonText}>＋ Добавить</Text></TouchableOpacity>
        </View>

        {selectedBookings.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>◇</Text>
            <Text style={styles.emptyTitle}>На эту дату заказов нет</Text>
            <Text style={styles.muted}>Добавь съёмку, чтобы она появилась в календаре</Text>
          </View>
        ) : (
          <FlatList
            data={selectedBookings}
            scrollEnabled={false}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <View style={styles.bookingCard}>
                <View style={styles.bookingTop}>
                  <Text style={styles.bookingEvent}>{item.event}</Text>
                  <TouchableOpacity onPress={() => deleteBooking(item)}><Text style={styles.deleteText}>Удалить</Text></TouchableOpacity>
                </View>
                <Text style={styles.bookingClient}>{item.client}</Text>
                {!!item.place && <Text style={styles.muted}>⌖ {item.place}</Text>}
                <View style={styles.bookingBottom}>
                  <Text style={styles.goldText}>{money(item.price)}</Text>
                  <Text style={styles.muted}>Предоплата: {money(item.deposit)}</Text>
                </View>
                <Text style={styles.balance}>Остаток: {money(Math.max(0, item.price - item.deposit))}</Text>
              </View>
            )}
          />
        )}

        <Text style={styles.footer}>ТВОЯ РАБОТА · ТВОЯ ИСТОРИЯ · ТВОЁ ВИДЕО</Text>
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Новый заказ</Text>
            <Text style={styles.inputLabel}>ИМЯ КЛИЕНТА *</Text>
            <TextInput value={client} onChangeText={setClient} placeholder="Например, Ахмед" placeholderTextColor="#777" style={styles.input} />
            <Text style={styles.inputLabel}>МЕРОПРИЯТИЕ</Text>
            <TextInput value={event} onChangeText={setEvent} placeholder="Свадьба" placeholderTextColor="#777" style={styles.input} />
            <Text style={styles.inputLabel}>ДАТА (ГГГГ-ММ-ДД)</Text>
            <TextInput value={date} onChangeText={setDate} placeholder="2026-08-12" placeholderTextColor="#777" style={styles.input} />
            <Text style={styles.inputLabel}>МЕСТО СЪЁМКИ</Text>
            <TextInput value={place} onChangeText={setPlace} placeholder="Город или ресторан" placeholderTextColor="#777" style={styles.input} />
            <View style={styles.twoColumns}>
              <View style={styles.half}>
                <Text style={styles.inputLabel}>СТОИМОСТЬ, ₽</Text>
                <TextInput value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="45000" placeholderTextColor="#777" style={styles.input} />
              </View>
              <View style={styles.half}>
                <Text style={styles.inputLabel}>ПРЕДОПЛАТА, ₽</Text>
                <TextInput value={deposit} onChangeText={setDeposit} keyboardType="numeric" placeholder="10000" placeholderTextColor="#777" style={styles.input} />
              </View>
            </View>
            <TouchableOpacity style={styles.saveButton} onPress={saveBooking}><Text style={styles.saveButtonText}>Сохранить заказ</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Отмена</Text></TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BACKGROUND },
  container: { padding: 20, paddingBottom: 40 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24, marginTop: 10 },
  eyebrow: { color: GOLD, fontSize: 10, letterSpacing: 2, marginBottom: 7 },
  title: { color: "#F6F1E7", fontSize: 25, fontWeight: "700" },
  logo: { width: 48, height: 48, borderRadius: 15, borderWidth: 1, borderColor: GOLD, alignItems: "center", justifyContent: "center" },
  logoText: { color: GOLD, fontSize: 16, fontWeight: "700", letterSpacing: 1 },
  statsRow: { flexDirection: "row", gap: 12 },
  statCard: { flex: 1, backgroundColor: PANEL, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: "#292929" },
  statLabel: { color: MUTED, fontSize: 9, letterSpacing: 1, marginBottom: 10 },
  statValue: { color: "#F6F1E7", fontSize: 27, fontWeight: "700" },
  statValueSmall: { color: GOLD, fontSize: 17, fontWeight: "700", marginTop: 5 },
  depositLine: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#292929", marginBottom: 22 },
  muted: { color: MUTED, fontSize: 12 },
  goldText: { color: GOLD, fontWeight: "700", fontSize: 14 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 14, marginTop: 4 },
  sectionTitle: { color: "#F6F1E7", fontSize: 19, fontWeight: "700", marginBottom: 4 },
  todayLink: { color: GOLD, fontSize: 13 },
  calendar: { backgroundColor: PANEL, borderRadius: 18, padding: 15, borderWidth: 1, borderColor: "#292929", marginBottom: 26 },
  monthRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  monthText: { color: "#F6F1E7", fontSize: 16, fontWeight: "600", textTransform: "capitalize" },
  arrow: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#292929", alignItems: "center", justifyContent: "center" },
  arrowText: { color: GOLD, fontSize: 25, lineHeight: 29 },
  weekRow: { flexDirection: "row", marginBottom: 8 },
  weekDay: { width: "14.2857%", textAlign: "center", color: MUTED, fontSize: 10, fontWeight: "600" },
  daysGrid: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: { width: "14.2857%", height: 43, alignItems: "center", justifyContent: "center", borderRadius: 10 },
  selectedDay: { backgroundColor: GOLD },
  dayText: { color: "#E8E3DA", fontSize: 13 },
  selectedDayText: { color: "#17130B", fontWeight: "800" },
  todayText: { color: GOLD, fontWeight: "800" },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: GOLD, marginTop: 2 },
  selectedDot: { backgroundColor: "#17130B" },
  legend: { flexDirection: "row", alignItems: "center", gap: 7, marginTop: 12 },
  addButton: { backgroundColor: GOLD, borderRadius: 10, paddingVertical: 10, paddingHorizontal: 13 },
  addButtonText: { color: "#17130B", fontSize: 12, fontWeight: "800" },
  emptyCard: { backgroundColor: PANEL, borderRadius: 16, padding: 25, alignItems: "center", borderWidth: 1, borderColor: "#292929" },
  emptyIcon: { color: GOLD, fontSize: 30, marginBottom: 10 },
  emptyTitle: { color: "#F6F1E7", fontSize: 14, fontWeight: "600", marginBottom: 7 },
  bookingCard: { backgroundColor: PANEL, borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: "#393126" },
  bookingTop: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  bookingEvent: { color: GOLD, fontSize: 12, fontWeight: "700" },
  deleteText: { color: "#D17D72", fontSize: 11 },
  bookingClient: { color: "#F6F1E7", fontSize: 18, fontWeight: "700", marginBottom: 7 },
  bookingBottom: { flexDirection: "row", justifyContent: "space-between", marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#333" },
  balance: { color: "#BDB7AA", fontSize: 11, marginTop: 8 },
  footer: { textAlign: "center", color: "#5F5B54", fontSize: 9, letterSpacing: 1.5, marginTop: 30 },
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.82)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#1C1C1C", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 28, maxHeight: "94%" },
  modalHandle: { width: 42, height: 4, borderRadius: 2, backgroundColor: "#555", alignSelf: "center", marginBottom: 18 },
  modalTitle: { color: "#F6F1E7", fontSize: 22, fontWeight: "700", marginBottom: 18 },
  inputLabel: { color: GOLD, fontSize: 9, letterSpacing: 1, marginBottom: 6, marginTop: 8 },
  input: { backgroundColor: "#292929", borderRadius: 10, color: "#F6F1E7", paddingHorizontal: 13, paddingVertical: 11, fontSize: 14 },
  twoColumns: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  saveButton: { backgroundColor: GOLD, borderRadius: 12, padding: 15, alignItems: "center", marginTop: 20 },
  saveButtonText: { color: "#17130B", fontWeight: "800", fontSize: 14 },
  cancelButton: { alignItems: "center", padding: 12 },
  cancelText: { color: MUTED, fontSize: 13 },
});
