"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Bike,
  ClipboardList,
  FileText,
  Loader2,
  Plus,
} from "lucide-react";
import { DocumentsModal } from "@/components/DocumentsModal";
import { ExpenseTimelineModal } from "@/components/ExpenseTimelineModal";
import { MaintenanceList } from "@/components/MaintenanceList";
import { MaintenanceModal } from "@/components/MaintenanceModal";
import { MileageUpdateModal } from "@/components/MileageUpdateModal";
import { ReceiptPreviewModal } from "@/components/ReceiptPreviewModal";
import { SettingsModal } from "@/components/SettingsModal";
import { TopNavBar } from "@/components/TopNavBar";
import { VehicleDrawerModal } from "@/components/VehicleDrawerModal";
import { VehicleProfileCard } from "@/components/VehicleProfileCard";
import { VehicleSpecsModal } from "@/components/VehicleSpecsModal";
import {
  formatNumber,
  formatThaiMediumDate,
  getCombinedMaintenanceStatus,
  getDateDueStatus,
  getDueStatus,
} from "@/lib/format";
import { repository } from "@/lib/repository";
import type {
  CreateCategoryInput,
  CreateDocumentInput,
  CreateGarageRepairInput,
  CreateVehicleInput,
  GarageRepair,
  MaintenanceCategory,
  MaintenanceLog,
  RecordCategoryServiceInput,
  UpdateCategoryInput,
  UpdateDocumentInput,
  UpdateGarageRepairInput,
  UpdateVehicleInput,
  Vehicle,
  VehicleDocument,
  VehicleSpecs,
} from "@/types/vehicle";

const LAST_VEHICLE_KEY = "vehicle-manual-active-id";

export function VehicleManualApp() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [activeVehicleId, setActiveVehicleId] = useState<string | null>(null);
  const [categories, setCategories] = useState<MaintenanceCategory[]>([]);
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [repairs, setRepairs] = useState<GarageRepair[]>([]);
  const [documents, setDocuments] = useState<VehicleDocument[]>([]);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isVehiclesOpen, setIsVehiclesOpen] = useState(false);
  const [isMileageModalOpen, setIsMileageModalOpen] = useState(false);
  const [isMaintenanceOpen, setIsMaintenanceOpen] = useState(false);
  const [maintenanceInitialTab, setMaintenanceInitialTab] = useState<
    "categories" | "garage"
  >("categories");
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDocumentsOpen, setIsDocumentsOpen] = useState(false);
  const [isSpecsOpen, setIsSpecsOpen] = useState(false);
  const [isExpenseOpen, setIsExpenseOpen] = useState(false);
  const [receiptPreview, setReceiptPreview] = useState<{
    url: string;
    title?: string;
  } | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const loadVehicleDetails = useCallback(async (vehicleId: string) => {
    const [cats, logList, repairList, docList] = await Promise.all([
      repository.listCategories(vehicleId),
      repository.listLogs(vehicleId),
      repository.listGarageRepairs(vehicleId),
      repository.listDocuments(vehicleId),
    ]);
    setCategories(cats);
    setLogs(logList);
    setRepairs(repairList);
    setDocuments(docList);
  }, []);

  const loadAll = useCallback(
    async (preferredVehicleId?: string | null) => {
      try {
        setErrorMessage(null);
        const list = await repository.listVehicles();
        setVehicles(list);

        if (list.length === 0) {
          setActiveVehicleId(null);
          setCategories([]);
          setLogs([]);
          setRepairs([]);
          setDocuments([]);
          return;
        }

        const savedId =
          typeof window !== "undefined"
            ? window.localStorage.getItem(LAST_VEHICLE_KEY)
            : null;
        const candidateId = preferredVehicleId ?? savedId;
        const found = list.find((v) => v.id === candidateId) ?? list[0];

        setActiveVehicleId(found.id);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(LAST_VEHICLE_KEY, found.id);
        }
        await loadVehicleDetails(found.id);
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการโหลดข้อมูล"
        );
      } finally {
        setLoading(false);
      }
    },
    [loadVehicleDetails]
  );

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const list = await repository.listVehicles();
        if (cancelled) return;
        setVehicles(list);
        setErrorMessage(null);

        if (list.length === 0) {
          setActiveVehicleId(null);
          setCategories([]);
          setLogs([]);
          setRepairs([]);
          setDocuments([]);
          return;
        }

        const savedId =
          typeof window !== "undefined"
            ? window.localStorage.getItem(LAST_VEHICLE_KEY)
            : null;
        const found = list.find((v) => v.id === savedId) ?? list[0];

        setActiveVehicleId(found.id);
        if (typeof window !== "undefined") {
          window.localStorage.setItem(LAST_VEHICLE_KEY, found.id);
        }

        const [cats, logList, repairList, docList] = await Promise.all([
          repository.listCategories(found.id),
          repository.listLogs(found.id),
          repository.listGarageRepairs(found.id),
          repository.listDocuments(found.id),
        ]);
        if (cancelled) return;
        setCategories(cats);
        setLogs(logList);
        setRepairs(repairList);
        setDocuments(docList);
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการโหลดข้อมูล"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const activeVehicle = useMemo(
    () => vehicles.find((v) => v.id === activeVehicleId) ?? null,
    [vehicles, activeVehicleId]
  );

  const pendingRechecks = useMemo(
    () =>
      repairs.filter(
        (r) => r.recheck_due_mileage !== null && !r.recheck_done
      ),
    [repairs]
  );

  const urgentDocuments = useMemo(() => {
    return documents
      .map((doc) => ({
        doc,
        ...getDateDueStatus(doc.expiry_date, doc.alert_before_days),
      }))
      .filter((item) => item.status === "overdue" || item.status === "warning")
      .sort((a, b) => (a.remainingDays ?? 0) - (b.remainingDays ?? 0));
  }, [documents]);

  const { overdueCount, warningCount } = useMemo(() => {
    if (!activeVehicle) return { overdueCount: 0, warningCount: 0 };
    let overdue = 0;
    let warning = 0;

    for (const c of categories) {
      const { status } = getCombinedMaintenanceStatus(
        c,
        activeVehicle.current_mileage,
        activeVehicle.alert_before_km
      );
      if (status === "overdue") overdue += 1;
      else if (status === "warning") warning += 1;
    }

    for (const r of pendingRechecks) {
      const { status } = getDueStatus(
        r.recheck_due_mileage,
        activeVehicle.current_mileage,
        activeVehicle.alert_before_km
      );
      if (status === "overdue") overdue += 1;
      else if (status === "warning") warning += 1;
    }

    return { overdueCount: overdue, warningCount: warning };
  }, [activeVehicle, categories, pendingRechecks]);

  // -------------------- Actions --------------------

  async function handleSelectVehicle(vehicleId: string) {
    setActiveVehicleId(vehicleId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LAST_VEHICLE_KEY, vehicleId);
    }
    try {
      setErrorMessage(null);
      await loadVehicleDetails(vehicleId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ไม่สามารถโหลดข้อมูลรถได้"
      );
    }
  }

  async function handleSaveMileage(newMileage: number) {
    if (!activeVehicle) return;
    try {
      setErrorMessage(null);
      const updated = await repository.updateVehicle(activeVehicle.id, {
        current_mileage: newMileage,
      });
      setVehicles((prev) =>
        prev.map((v) => (v.id === updated.id ? updated : v))
      );
      showToast(`อัปเดตเลขไมล์เป็น ${newMileage.toLocaleString("th-TH")} กม. แล้ว`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "อัปเดตเลขไมล์ไม่สำเร็จ"
      );
    }
  }

  async function handleCreateVehicle(
    input: CreateVehicleInput,
    photoFile?: File | null
  ) {
    try {
      setErrorMessage(null);
      let created = await repository.createVehicle(input);
      if (photoFile) {
        const imageUrl = await repository.uploadVehicleImage(
          photoFile,
          created.id
        );
        created = await repository.updateVehicle(created.id, {
          image_url: imageUrl,
        });
      }
      await loadAll(created.id);
      showToast(`เพิ่มรถ “${created.name}” เรียบร้อยแล้ว`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ไม่สามารถเพิ่มรถได้"
      );
    }
  }

  async function handleUpdateVehicle(
    id: string,
    input: UpdateVehicleInput,
    photoFile?: File | null
  ) {
    try {
      setErrorMessage(null);
      const nextInput: UpdateVehicleInput = { ...input };
      if (photoFile) {
        nextInput.image_url = await repository.uploadVehicleImage(photoFile, id);
      }
      const updated = await repository.updateVehicle(id, nextInput);
      setVehicles((prev) =>
        prev.map((v) => (v.id === updated.id ? updated : v))
      );
      showToast("บันทึกข้อมูลรถเรียบร้อยแล้ว");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "บันทึกข้อมูลรถไม่สำเร็จ"
      );
    }
  }

  async function handleSaveSpecs(specs: VehicleSpecs) {
    if (!activeVehicle) return;
    await handleUpdateVehicle(activeVehicle.id, { specs });
  }

  async function handleUploadProfilePhoto(file: File) {
    if (!activeVehicle) return;
    await handleUpdateVehicle(activeVehicle.id, {}, file);
  }

  async function handleDeleteVehicle(id: string) {
    try {
      setErrorMessage(null);
      await repository.deleteVehicle(id);
      await loadAll(null);
      showToast("ลบข้อมูลรถเรียบร้อยแล้ว");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ลบข้อมูลรถไม่สำเร็จ"
      );
    }
  }

  async function handleCreateCategory(input: CreateCategoryInput) {
    try {
      setErrorMessage(null);
      const created = await repository.createCategory(input);
      setCategories((prev) => [...prev, created]);
      showToast(`เพิ่มหมวดหมู่ “${created.name}” แล้ว`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "เพิ่มหมวดหมู่ไม่สำเร็จ"
      );
    }
  }

  async function handleUpdateCategory(id: string, input: UpdateCategoryInput) {
    try {
      setErrorMessage(null);
      const updated = await repository.updateCategory(id, input);
      setCategories((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      showToast(`แก้ไขหมวดหมู่ “${updated.name}” แล้ว`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "แก้ไขหมวดหมู่ไม่สำเร็จ"
      );
    }
  }

  async function handleDeleteCategory(id: string) {
    try {
      setErrorMessage(null);
      await repository.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      showToast("ลบหมวดหมู่เรียบร้อยแล้ว");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ลบหมวดหมู่ไม่สำเร็จ"
      );
    }
  }

  async function handleRecordService(input: RecordCategoryServiceInput) {
    try {
      setErrorMessage(null);
      await repository.recordCategoryService(input);
      if (activeVehicle) {
        await loadAll(activeVehicle.id);
      }
      showToast(`บันทึก “${input.category.name}” เรียบร้อยแล้ว`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "บันทึกการซ่อมบำรุงไม่สำเร็จ"
      );
    }
  }

  async function handleDeleteLog(id: string) {
    try {
      setErrorMessage(null);
      await repository.deleteLog(id);
      setLogs((prev) => prev.filter((l) => l.id !== id));
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ลบประวัติไม่สำเร็จ"
      );
    }
  }

  async function handleCreateRepair(input: CreateGarageRepairInput) {
    try {
      setErrorMessage(null);
      await repository.createGarageRepair(input);
      if (activeVehicle) {
        await loadAll(activeVehicle.id);
      }
      showToast("บันทึกการซ่อมที่อู่เรียบร้อยแล้ว");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "บันทึกการซ่อมที่อู่ไม่สำเร็จ"
      );
    }
  }

  async function handleUpdateRepair(
    id: string,
    input: UpdateGarageRepairInput
  ) {
    try {
      setErrorMessage(null);
      const updated = await repository.updateGarageRepair(
        id,
        input,
        activeVehicle?.id
      );
      setRepairs((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      showToast("อัปเดตบันทึกการซ่อมที่อู่แล้ว");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "อัปเดตข้อมูลไม่สำเร็จ"
      );
    }
  }

  async function handleDeleteRepair(id: string) {
    try {
      setErrorMessage(null);
      await repository.deleteGarageRepair(id);
      setRepairs((prev) => prev.filter((r) => r.id !== id));
      showToast("ลบบันทึกการซ่อมที่อู่แล้ว");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ลบบันทึกไม่สำเร็จ"
      );
    }
  }

  async function handleCreateDocument(input: CreateDocumentInput) {
    try {
      setErrorMessage(null);
      const created = await repository.createDocument(input);
      setDocuments((prev) =>
        [...prev, created].sort((a, b) =>
          a.expiry_date.localeCompare(b.expiry_date)
        )
      );
      showToast(`บันทึก “${created.title}” เรียบร้อยแล้ว`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "บันทึกเอกสารไม่สำเร็จ"
      );
    }
  }

  async function handleUpdateDocument(id: string, input: UpdateDocumentInput) {
    try {
      setErrorMessage(null);
      const updated = await repository.updateDocument(
        id,
        input,
        activeVehicle?.id
      );
      setDocuments((prev) =>
        prev
          .map((d) => (d.id === updated.id ? updated : d))
          .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date))
      );
      showToast(`อัปเดต “${updated.title}” แล้ว`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "อัปเดตเอกสารไม่สำเร็จ"
      );
    }
  }

  async function handleDeleteDocument(id: string) {
    try {
      setErrorMessage(null);
      await repository.deleteDocument(id);
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      showToast("ลบเอกสารเรียบร้อยแล้ว");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "ลบเอกสารไม่สำเร็จ"
      );
    }
  }

  function openMaintenanceModal(tab: "categories" | "garage" = "categories") {
    setMaintenanceInitialTab(tab);
    setIsMaintenanceOpen(true);
  }

  return (
    <div className="min-h-screen bg-[#fffaf5] pb-12">
      {/* แถบเมนูด้านบน */}
      <TopNavBar
        activeVehicle={activeVehicle}
        vehicleCount={vehicles.length}
        overdueCount={overdueCount}
        onOpenVehicles={() => setIsVehiclesOpen(true)}
        onOpenMileageModal={() => setIsMileageModalOpen(true)}
        onOpenMaintenance={() => openMaintenanceModal("categories")}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* เนื้อหาหลัก */}
      <main className="mx-auto max-w-2xl space-y-4 px-3 pt-4 sm:px-4">
        {errorMessage && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {errorMessage}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-slate-400">
            <Loader2 className="h-7 w-7 animate-spin text-orange-500" />
            <p className="mt-2 text-xs font-medium">กำลังโหลดคู่มือดูแลรถ...</p>
          </div>
        ) : !activeVehicle ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center shadow-xs">
            <Bike className="mx-auto h-12 w-12 text-slate-300" />
            <h1 className="mt-3 text-lg font-bold text-slate-900">
              ยังไม่มีรถในคู่มือของคุณ
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              เริ่มต้นด้วยการเพิ่มมอเตอร์ไซค์หรือรถยนต์คันแรกของคุณ
            </p>
            <button
              type="button"
              onClick={() => setIsVehiclesOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-bold text-white shadow-xs hover:bg-orange-600"
            >
              <Plus className="h-4 w-4" />
              เพิ่มรถคันแรก
            </button>
          </div>
        ) : (
          <>
            <VehicleProfileCard
              vehicle={activeVehicle}
              overdueCount={overdueCount}
              warningCount={warningCount}
              onUploadPhoto={handleUploadProfilePhoto}
            />

            {/* เมนูทางลัด: เอกสารรถ / สเปกรถ / ค่าใช้จ่าย */}
            <section
              aria-label="เมนูลัดดูแลรถ"
              className="grid grid-cols-3 gap-2"
            >
              <button
                type="button"
                onClick={() => setIsDocumentsOpen(true)}
                className="relative flex flex-col items-center justify-center gap-1 rounded-2xl border border-orange-200/80 bg-white px-2 py-3 text-slate-800 shadow-xs transition hover:border-orange-400 hover:bg-orange-50/50 active:scale-[0.98]"
              >
                <FileText className="h-5 w-5 text-orange-500" />
                <span className="text-xs font-bold">ภาษี / พ.ร.บ.</span>
                {urgentDocuments.length > 0 && (
                  <span className="absolute right-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                    {urgentDocuments.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsSpecsOpen(true)}
                className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-orange-200/80 bg-white px-2 py-3 text-slate-800 shadow-xs transition hover:border-orange-400 hover:bg-orange-50/50 active:scale-[0.98]"
              >
                <ClipboardList className="h-5 w-5 text-orange-500" />
                <span className="text-xs font-bold">สเปกรถ</span>
              </button>

              <button
                type="button"
                onClick={() => setIsExpenseOpen(true)}
                className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-orange-200/80 bg-white px-2 py-3 text-slate-800 shadow-xs transition hover:border-orange-400 hover:bg-orange-50/50 active:scale-[0.98]"
              >
                <BarChart3 className="h-5 w-5 text-orange-500" />
                <span className="text-xs font-bold">ค่าใช้จ่าย</span>
              </button>
            </section>

            {/* แถบแจ้งเตือนเอกสารใกล้หมดอายุ / หมดอายุแล้ว */}
            {urgentDocuments.length > 0 && (
              <section
                aria-label="แจ้งเตือนเอกสารรถ"
                className="rounded-2xl border border-rose-200 bg-rose-50/60 p-3.5"
              >
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <AlertTriangle className="h-4 w-4" />
                    เอกสารใกล้หมดอายุ / หมดอายุแล้ว
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDocumentsOpen(true)}
                    className="text-xs font-bold text-orange-600 hover:underline"
                  >
                    จัดการทั้งหมด
                  </button>
                </div>
                <div className="space-y-1.5">
                  {urgentDocuments.map(({ doc, status, remainingDays }) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setIsDocumentsOpen(true)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-left text-xs shadow-2xs transition hover:bg-orange-50/60"
                    >
                      <div className="min-w-0">
                        <div className="truncate font-bold text-slate-900">
                          {doc.title}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          หมดอายุ {formatThaiMediumDate(doc.expiry_date)}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          status === "overdue"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-orange-100 text-orange-800"
                        }`}
                      >
                        {remainingDays !== null && remainingDays <= 0
                          ? `หมดอายุ ${formatNumber(Math.abs(remainingDays))} วัน`
                          : remainingDays !== null
                            ? `อีก ${formatNumber(remainingDays)} วัน`
                            : "-"}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <MaintenanceList
              vehicle={activeVehicle}
              categories={categories}
              pendingRechecks={pendingRechecks}
              onRecordService={handleRecordService}
              onMarkRecheckDone={(repairId) =>
                handleUpdateRepair(repairId, { recheck_done: true })
              }
              onOpenMaintenance={openMaintenanceModal}
            />
          </>
        )}
      </main>

      {/* Toast แจ้งเตือนสั้นๆ */}
      {toastMessage && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-lg">
          {toastMessage}
        </div>
      )}

      {/* Modals */}
      {isVehiclesOpen && (
        <VehicleDrawerModal
          vehicles={vehicles}
          activeVehicleId={activeVehicleId}
          onClose={() => setIsVehiclesOpen(false)}
          onSelectVehicle={handleSelectVehicle}
          onCreateVehicle={handleCreateVehicle}
        />
      )}

      {activeVehicle && isMileageModalOpen && (
        <MileageUpdateModal
          key={`${activeVehicle.id}-${activeVehicle.current_mileage}`}
          vehicle={activeVehicle}
          onClose={() => setIsMileageModalOpen(false)}
          onSaveMileage={handleSaveMileage}
        />
      )}

      {activeVehicle && isMaintenanceOpen && (
        <MaintenanceModal
          key={`${activeVehicle.id}-${maintenanceInitialTab}`}
          initialTab={maintenanceInitialTab}
          vehicle={activeVehicle}
          categories={categories}
          logs={logs}
          repairs={repairs}
          onClose={() => setIsMaintenanceOpen(false)}
          onCreateCategory={handleCreateCategory}
          onUpdateCategory={handleUpdateCategory}
          onDeleteCategory={handleDeleteCategory}
          onRecordService={handleRecordService}
          onDeleteLog={handleDeleteLog}
          onCreateRepair={handleCreateRepair}
          onUpdateRepair={handleUpdateRepair}
          onDeleteRepair={handleDeleteRepair}
          onPreviewReceipt={(url, title) => setReceiptPreview({ url, title })}
        />
      )}

      {activeVehicle && isDocumentsOpen && (
        <DocumentsModal
          key={activeVehicle.id}
          vehicle={activeVehicle}
          documents={documents}
          onClose={() => setIsDocumentsOpen(false)}
          onCreateDocument={handleCreateDocument}
          onUpdateDocument={handleUpdateDocument}
          onDeleteDocument={handleDeleteDocument}
          onPreviewReceipt={(url, title) => setReceiptPreview({ url, title })}
        />
      )}

      {activeVehicle && isSpecsOpen && (
        <VehicleSpecsModal
          key={`${activeVehicle.id}-${activeVehicle.updated_at}`}
          vehicle={activeVehicle}
          onClose={() => setIsSpecsOpen(false)}
          onSaveSpecs={handleSaveSpecs}
        />
      )}

      {activeVehicle && isExpenseOpen && (
        <ExpenseTimelineModal
          key={activeVehicle.id}
          vehicle={activeVehicle}
          logs={logs}
          repairs={repairs}
          documents={documents}
          onClose={() => setIsExpenseOpen(false)}
          onPreviewReceipt={(url, title) => setReceiptPreview({ url, title })}
        />
      )}

      {activeVehicle && isSettingsOpen && (
        <SettingsModal
          key={activeVehicle.id}
          vehicle={activeVehicle}
          onClose={() => setIsSettingsOpen(false)}
          onUpdateVehicle={handleUpdateVehicle}
          onDeleteVehicle={handleDeleteVehicle}
        />
      )}

      {receiptPreview && (
        <ReceiptPreviewModal
          url={receiptPreview.url}
          title={receiptPreview.title}
          onClose={() => setReceiptPreview(null)}
        />
      )}
    </div>
  );
}
