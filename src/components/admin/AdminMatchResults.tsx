"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useT } from "@/lib/store";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TrophyIcon, RefreshIcon, EditIcon } from "@/components/icons";
import type { Tournament } from "@/lib/types";

// ====== Point calculation (mirrors API) ======
// points = kills * 10 + placementPoints(position)
const KILL_POINTS = 10;
function placementPoints(position: number): number {
  if (position === 1) return 50;
  if (position === 2) return 40;
  if (position === 3) return 35;
  if (position === 4) return 30;
  if (position >= 5 && position <= 10) return 20;
  if (position >= 11 && position <= 20) return 10;
  return 5;
}
function calcPoints(kills: number, position: number): number {
  return kills * KILL_POINTS + placementPoints(position);
}

interface ResultPlayer {
  userId: string;
  name: string;
  username: string;
  ttid: string;
  kills: number;
  position: number;
  points?: number;
  prizeWon?: number;
  result?: string;
  resultEntered?: boolean;
}

interface PlayerRow {
  userId: string;
  name: string;
  username: string;
  ttid: string;
  kills: number;
  position: number;
  prizeWon: number;
  resultEntered?: boolean;
  result?: string;
  points?: number;
}

export default function AdminMatchResults() {
  const t = useT();
  const { toast } = useToast();

  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loadingT, setLoadingT] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("");

  const [rows, setRows] = useState<PlayerRow[]>([]);
  const [loadingP, setLoadingP] = useState(false);
  const [resultsExist, setResultsExist] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Fetch tournaments (only active or completed are eligible for results)
  useEffect(() => {
    let mounted = true;
    setLoadingT(true);
    api
      .get("/api/tournaments")
      .then((res: any) => {
        if (!mounted) return;
        const all: Tournament[] = res?.tournaments || [];
        setTournaments(
          all.filter(
            (x) => x.status === "active" || x.status === "completed"
          )
        );
      })
      .catch(() => {
        if (mounted) setTournaments([]);
      })
      .finally(() => {
        if (mounted) setLoadingT(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadResults = useCallback(async (id: string) => {
    setLoadingP(true);
    setEditMode(false);
    try {
      // First check if results exist via GET /results
      const res: any = await api.get(`/api/tournaments/${id}/results`);
      const results: ResultPlayer[] = (res?.results || []) as ResultPlayer[];
      const hasResults =
        results.length > 0 && results.some((r) => r.resultEntered);

      if (hasResults) {
        // Results already entered — show read-only
        setRows(
          results.map((r) => ({
            userId: r.userId,
            name: r.name,
            username: r.username,
            ttid: r.ttid,
            kills: r.kills || 0,
            position: r.position || 0,
            prizeWon: r.prizeWon || 0,
            resultEntered: r.resultEntered,
            result: r.result,
            points: r.points,
          }))
        );
        setResultsExist(true);
      } else {
        // No results yet — fetch registered players as empty rows
        try {
          const pres: any = await api.get(`/api/tournaments/${id}/players`);
          const players: any[] = pres?.players || [];
          setRows(
            players.map((p) => ({
              userId: p.userId,
              name: p.user?.name || "",
              username: p.user?.username || "",
              ttid: p.user?.ttid || "",
              kills: 0,
              position: 0,
              prizeWon: 0,
            }))
          );
        } catch {
          setRows([]);
        }
        setResultsExist(false);
      }
    } catch {
      setRows([]);
      setResultsExist(false);
    } finally {
      setLoadingP(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadResults(selectedId);
    } else {
      setRows([]);
      setResultsExist(false);
      setEditMode(false);
    }
  }, [selectedId, loadResults]);

  const updateField = (
    userId: string,
    field: "kills" | "position" | "prizeWon",
    value: string
  ) => {
    setRows((prev) =>
      prev.map((p) =>
        p.userId === userId
          ? {
              ...p,
              [field]:
                value === "" ? 0 : Math.max(0, Number(value) || 0),
            }
          : p
      )
    );
  };

  const selectedTournament = useMemo(
    () => tournaments.find((x) => x.id === selectedId) || null,
    [tournaments, selectedId]
  );

  const totalPointsPreview = useMemo(
    () =>
      rows.reduce(
        (sum, r) => sum + (r.position > 0 ? calcPoints(r.kills, r.position) : 0),
        0
      ),
    [rows]
  );

  const validResults = rows
    .filter((r) => r.position > 0)
    .map((r) => ({
      userId: r.userId,
      kills: r.kills || 0,
      position: r.position,
      prizeWon: r.prizeWon || 0,
    }));

  const handleSubmit = async () => {
    if (!selectedId || submitting) return;
    if (validResults.length === 0) {
      toast({
        title: t("error"),
        description: t("noPlayersRegistered"),
        variant: "destructive",
      });
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/api/tournaments/${selectedId}/results`, {
        results: validResults,
      });
      toast({
        title: t("success"),
        description: t("resultsSubmitted"),
      });
      await loadResults(selectedId);
    } catch (err: any) {
      toast({
        title: t("error"),
        description: err?.message || "Failed to submit results",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900 dark:text-gray-100">
          <TrophyIcon size={20} className="text-blue-600" />
          {t("matchResults")}
        </h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {t("enterResults")}
        </p>
      </div>

      {/* Tournament selector card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-sm p-4">
        <Label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {t("selectTournament")}
        </Label>
        {loadingT ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <Select
            value={selectedId}
            onValueChange={(v) => setSelectedId(v)}
          >
            <SelectTrigger className="w-full bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700">
              <SelectValue placeholder={t("selectTournament")} />
            </SelectTrigger>
            <SelectContent>
              {tournaments.length === 0 ? (
                <SelectItem value="__none" disabled>
                  No active tournaments
                </SelectItem>
              ) : (
                tournaments.map((t_) => (
                  <SelectItem key={t_.id} value={t_.id}>
                    {t_.name} · {t_.type} · {t_.status}
                  </SelectItem>
                ))
              )}
            </SelectContent>
          </Select>
        )}

        {selectedTournament && (
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <InfoCell label={t("type")} value={selectedTournament.type} />
            <InfoCell
              label={t("map")}
              value={selectedTournament.map}
            />
            <InfoCell
              label={t("totalSlots")}
              value={`${selectedTournament.filledSlots}/${selectedTournament.totalSlots}`}
            />
            <InfoCell label={t("status")} value={selectedTournament.status} />
          </div>
        )}
      </div>

      {/* Results card */}
      {selectedId && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 px-4 py-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">
              {t("registeredPlayers")}
            </h3>
            {resultsExist && !editMode && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditMode(true)}
                className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
              >
                <EditIcon size={14} />
                {t("editResults")}
              </Button>
            )}
          </div>

          {/* Status banner if results already entered */}
          {resultsExist && (
            <div className="border-b border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-900/20 px-4 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
              {t("resultsExist")}
            </div>
          )}

          {loadingP ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-sm text-gray-500 dark:text-gray-400">
              {t("noPlayersRegistered")}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-gray-200 dark:border-gray-800">
                      <TableHead className="px-3 text-gray-700 dark:text-gray-300">
                        {t("player")}
                      </TableHead>
                      <TableHead className="px-3 text-gray-700 dark:text-gray-300">
                        {t("kills")}
                      </TableHead>
                      <TableHead className="px-3 text-gray-700 dark:text-gray-300">
                        {t("placement")}
                      </TableHead>
                      <TableHead className="px-3 text-right text-gray-700 dark:text-gray-300">
                        {t("points")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => {
                      const points =
                        r.position > 0
                          ? calcPoints(r.kills, r.position)
                          : 0;
                      const isReadOnly = resultsExist && !editMode;
                      return (
                        <TableRow
                          key={r.userId}
                          className="border-gray-200 dark:border-gray-800"
                        >
                          <TableCell className="px-3">
                            <div className="font-medium text-gray-900 dark:text-gray-100">
                              {r.name}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              @{r.username}
                            </div>
                          </TableCell>
                          <TableCell className="px-3">
                            <Input
                              type="number"
                              min={0}
                              value={r.kills}
                              disabled={isReadOnly}
                              onChange={(e) =>
                                updateField(r.userId, "kills", e.target.value)
                              }
                              className="h-9 w-20 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 disabled:opacity-70"
                            />
                          </TableCell>
                          <TableCell className="px-3">
                            <Input
                              type="number"
                              min={1}
                              value={r.position || ""}
                              disabled={isReadOnly}
                              placeholder="1"
                              onChange={(e) =>
                                updateField(
                                  r.userId,
                                  "position",
                                  e.target.value
                                )
                              }
                              className="h-9 w-20 bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-700 disabled:opacity-70"
                            />
                          </TableCell>
                          <TableCell className="px-3 text-right">
                            <span className="inline-flex min-w-[2.5rem] justify-center rounded-md bg-blue-50 dark:bg-blue-900/30 px-2 py-1 text-sm font-bold text-blue-700 dark:text-blue-300">
                              {r.position > 0 ? points : "—"}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Point calc legend + total */}
              <div className="border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/40 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="text-gray-500 dark:text-gray-400">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">
                      {t("pointsPreview")}:
                    </span>{" "}
                    kills × 10 + placement pts (1st=50 · 2nd=40 · 3rd=35 · 4th=30 · 5–10=20 · 11–20=10 · 21+=5)
                  </div>
                  <div className="font-bold text-blue-700 dark:text-blue-300">
                    {t("totalPoints")}: {totalPointsPreview}
                  </div>
                </div>
              </div>

              {/* Submit (only when no results yet or in edit mode) */}
              {(!resultsExist || editMode) && (
                <div className="flex items-center justify-end gap-2 border-t border-gray-200 dark:border-gray-800 p-3">
                  <Button
                    variant="outline"
                    onClick={() =>
                      editMode ? setEditMode(false) : setSelectedId("")
                    }
                    disabled={submitting}
                    className="border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                  >
                    {t("cancel")}
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={submitting || validResults.length === 0}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    {submitting ? (
                      <>
                        <RefreshIcon size={14} className="animate-spin" />
                        {t("loading")}
                      </>
                    ) : (
                      <>
                        <TrophyIcon size={14} />
                        {t("submitResults")}
                      </>
                    )}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Empty hint when no tournament selected */}
      {!selectedId && !loadingT && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-lg shadow-sm p-8 text-center text-sm text-gray-500 dark:text-gray-400">
          {t("selectTournament")}
        </div>
      )}
    </div>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-gray-50 dark:bg-gray-800/50 px-2.5 py-1.5">
      <div className="text-[10px] uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {label}
      </div>
      <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {value}
      </div>
    </div>
  );
}
