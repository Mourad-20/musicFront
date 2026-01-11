import { Injectable, signal } from "@angular/core";
import { BehaviorSubject, Observable } from "rxjs";
import { take, map, firstValueFrom } from "rxjs";
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
} from "@angular/common/http";
import { environment } from "../../environments/environment";
//import { Track, Playlist, Artist } from "../models/track.model";
import {
  PlayerState,
  Track,
  playlistObj,
  TrackInfo,
  HistorieState,
} from "../interfaces/app.interfaces";
import { TrackService } from "./track.service";
@Injectable({
  providedIn: "root",
})
export class MusicService {
  private headers = new HttpHeaders({ "Content-Type": "application/json" });
  currentTrack = signal<Track | null>(null);
  PlaylistSelected = signal<playlistObj | null>(null);
  isPlaying = signal<boolean>(false);
  currentTime = signal<number>(0);
  favorites = signal<Set<string>>(new Set());
  nearEndTriggered = false;
  private readonly URL_TTL = 55 * 60 * 1000;
  private urlCache = new Map<string, { url: string; expiresAt: number }>();
  private audio: HTMLAudioElement;
  private playerState = new BehaviorSubject<PlayerState>({
    currentTrack: null,
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    playlist: [],
    playlistSugg: [],
    currentIndex: -1,
    isLoading: false,
  });
  private historiqueTraks = new BehaviorSubject<HistorieState>({
    tracklist: [],
  });
  public playerState$: Observable<PlayerState> =
    this.playerState.asObservable();
  public historiqueTraks$: Observable<HistorieState> =
    this.historiqueTraks.asObservable();
  constructor(private http: HttpClient, private trackService: TrackService) {
    this.audio = new Audio();
    this.setupAudioListeners();
  }
  private preloadNextTrack(track: Track): void {
    this.geturl(track.url).then((url) => {
      if (!url) return;
    });
  }
  private setupAudioListeners() {
    this.audio.addEventListener("timeupdate", () => {
      this.updateState({ currentTime: this.audio.currentTime });
      if (
        this.audio.duration &&
        !this.nearEndTriggered &&
        this.audio.duration - this.audio.currentTime <= 22
      ) {
        this.nearEndTriggered = true;
        const { playlist, playlistSugg } = this.playerState.value;
        var next = this.getnext(
          playlist !== null && playlist.length > 0 ? playlist : playlistSugg
        );
        var _ = this.preloadNextTrack(next);
      }
    });

    this.audio.addEventListener("durationchange", () => {
      this.updateState({ duration: this.audio.duration });
    });

    this.audio.addEventListener("ended", () => {
      this.next();
    });

    this.audio.addEventListener("play", () => {
      this.updateState({ isPlaying: true });
    });

    this.audio.addEventListener("pause", () => {
      this.updateState({ isPlaying: false });
    });
  }
  private updateState(partial: Partial<PlayerState>) {
    this.playerState.next({ ...this.playerState.value, ...partial });
  }
  public updateHistoriState(partial: Partial<HistorieState>) {
    this.historiqueTraks.next({ ...this.historiqueTraks.value, ...partial });
  }

  setPlaylistSugg(listMorceu: Track[]) {
    this.updateState({ playlistSugg: listMorceu });
  }

  setPlaylistQeue(listMorceu: Track[]) {
    this.updateState({ playlist: listMorceu });
  }
  sethistorique(listMorceu: Track[]) {
    this.updateHistoriState({ tracklist: listMorceu });
  }
  appendToHistoryList(newTracks: Track[]) {
    const currentState = this.historiqueTraks.getValue();

    this.historiqueTraks.next({
      ...currentState,
      tracklist: [...currentState.tracklist, ...newTracks],
    });
  }
  addToHistory(track: Track): void {
    const currentState = this.historiqueTraks.getValue();
    const updatedList = [
      track,
      ...currentState.tracklist.filter((t) => t.url !== track.url),
    ];

    this.historiqueTraks.next({
      ...currentState,
      tracklist: updatedList,
    });
  }
  listHistorySync(limit?: number): Track[] {
    const list = this.historiqueTraks.getValue().tracklist;
    return limit ? list.slice(0, limit) : list;
  }
  next() {
    const { playlist, playlistSugg } = this.playerState.value;
    var next = this.getnext(
      playlist !== null && playlist.length > 0 ? playlist : playlistSugg
    );
    this.playTrack(next);
  }
  getnext(list: Track[]) {
    const { currentTrack } = this.playerState.value;
    var index = list.findIndex((track) => track.url === currentTrack?.url);
    //index=index !== -1 ? index : 0;
    const lastIndex = list.length - 1;
    return index !== lastIndex
      ? (currentTrack?.url || "") != list[index + 1].url
        ? list[index + 1]
        : list[index + 1 !== lastIndex ? index + 2 : index + 1]
      : list[0];
  }
  seek(time: number) {
    this.audio.currentTime = time;
  }
  previous() {
    this.playTrack(this.listHistorySync(2)[1]);
  }
  extractdurationString(info: string | any): string {
    if ((info ?? "") === "") {
      return "00:00";
    }
    var infojson = JSON.parse(info);
    if (infojson.duration) {
      let duration = infojson.duration;
      if (duration.startsWith("00:")) {
        duration = duration.substring(3);
      }
      return duration;
    }

    return "00:00";
  }
  async loadTrack(track: Track) {
    this.nearEndTriggered = false;
    var sugg = await this.getSugg(track);
    this.updateState({
      playlistSugg: sugg,
    });

    //const videoId = this.extractVideoId(track.url);
    //const apiUrl = `${environment.serverBase}/GetMorceau?input=${videoId}&fromsource=false`;

    try {
      /*const response: string =
        (await this.http.get(apiUrl, { responseType: "text" }).toPromise()) ??
        "";
      const data = JSON.parse(response);*/
      this.audio.src = await this.geturl(track.url);
      this.updateState({ isLoading: false });
      this.play();
      this.addToHistory(track);
    } catch (error) {
      console.error("Error loading track:", error);
      this.updateState({ isLoading: false });
    }
  }
  public extractVideoId(url: string): string {
    const match = url.match(/[?&]v=([^&]+)/);
    return match ? match[1] : "";
  }
  play() {
    if (this.audio.src) {
      this.audio.play().catch((err) => console.error("Play error:", err));
    }
  }

  pause() {
    this.audio.pause();
  }

  togglePlay() {
    this.isPlaying.update((playing) => !playing);
    if (this.playerState.value.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }
  getTracks(): Track[] {
    return [];
  }

  getPlaylists(): playlistObj[] {
    return [];
  }

  getArtists(): object[] {
    return [];
  }

  getTrackById(id: string): Track | undefined {
    return;
  }

  getPlaylistById1(id: number): Track[] | undefined {
    this.getMorceauPyliste(id).subscribe((res: any) => {
      var traks: Track[] = res["morceauVMs"];
      return traks;
      //this.start(this.listTrackPlylist?.[0], false, true);
      //this.pageService.queueTrack = res["morceauVMs"];
      //this.pageService.idplylist = item.id;
    });

    /*const playlist = this.mockPlaylists.find((p) => p.id === id);
    if (playlist) {
      return {
        ...playlist,
        tracks: this.mockTracks.slice(0, 8),
      };
    }*/
    return undefined;
  }

  async getPlaylistById(id: number): Promise<Track[]> {
    const res: any = await this.getMorceauPyliste(id).toPromise();
    return res["morceauVMs"];
  }
  getMorceauPyliste(id: number) {
    let options = { headers: this.headers, withCredentials: true };
    let data = {};
    //return this.http.get(  environment.serverBase+  'api/morceau/GetlistAudio', data);
    return this.http.get(
      environment.serverBase + "/GetMorceauPlaylist?id=" + id,
      data
    );
  }
  async playTrack(track: Track): Promise<void> {
    this.updateState({
      isLoading: true,
      currentTrack: track,
      duration: 0,
      currentTime: 0,
    });
    this.currentTrack.set(track);
    this.isPlaying.set(true);

    this.loadTrack(track);
  }
  async geturl(trackUrl: string, fromsource: boolean = false) {
    const now = Date.now();
    if (this.urlCache.has(trackUrl)) {
      const cached = this.urlCache.get(trackUrl);

      // ✅ cache صالح
      if (cached && cached.expiresAt > now) {
        return cached.url;
      }
    }
    const videoId = this.extractVideoId(trackUrl);
    const apiUrl = `${environment.serverBase}/GetMorceau?input=${videoId}&fromsource=${fromsource}`;
    const response: string =
      (await this.http.get(apiUrl, { responseType: "text" }).toPromise()) ?? "";
    const data = JSON.parse(response);
    const url = data.Url || "";
    if (data.Url) {
      this.urlCache.set(trackUrl, {
        url,
        expiresAt: now + this.URL_TTL,
      });

      // cleanup
      this.cleanupCache();
      /////////
      // this.urlCache.set(trackUrl, data.Url); // ✅ cache
    }
    return data.Url || "";
  }
  private cleanupCache(): void {
    const now = Date.now();

    for (const [key, value] of this.urlCache) {
      if (value.expiresAt <= now) {
        this.urlCache.delete(key);
      }
    }
    // limit size
    if (this.urlCache.size > 20) {
      const firstKey = this.urlCache.keys().next().value;
      if (firstKey !== undefined) {
        this.urlCache.delete(firstKey);
      }
    }
  }
  async getSugg(track: Track): Promise<Track[]> {
    /*this.afterPlay(track).subscribe((res: any) => {
      this.loadingsug = false;
      this.playlistsug = res["morceauDMs"];
      this.listtoply = res["morceauDMs"];
      this.plysugKey = res["plysugKey"];
    });*/
    const res: any = await firstValueFrom(this.afterPlay(track));
    return res["morceauDMs"];
  }
  GetMorceausug(text: string, key: string) {
    let data = {};
    return this.http.get(
      environment.serverBase +
        "/GetMorceausug?input=" +
        text +
        "&nextKey=" +
        key,
      data
    );
  }
  async GetsugPlay(text: string) {
    let data = {};
    var get = this.http.get(
      environment.serverBase + "/GetsugPlay?input=" + text + "&nextKey=",
      data
    );
    const res: any = await firstValueFrom(get);
    return res["morceauDMs"];
  }
  afterPlay(track: Track) {
    let options = { headers: this.headers, withCredentials: true };
    return this.http.post(environment.serverBase + "/afterPlay", track);
  }
  nextTrack(): void {
    const current = this.currentTrack();
    if (!current) return;

    //const currentIndex = this.mockTracks.findIndex((t) => t.id === current.id);
    //const nextIndex = (currentIndex + 1) % this.mockTracks.length;
    //this.playTrack(this.mockTracks[nextIndex]);
  }

  previousTrack(): void {
    const current = this.currentTrack();
    if (!current) return;

    //const currentIndex = this.mockTracks.findIndex((t) => t.id === current.id);
    //const prevIndex =
    // currentIndex === 0 ? this.mockTracks.length - 1 : currentIndex - 1;
    //this.playTrack(this.mockTracks[prevIndex]);
  }

  toggleFavorite(trackId: string): void {
    const favs = new Set(this.favorites());
    if (favs.has(trackId)) {
      favs.delete(trackId);
    } else {
      favs.add(trackId);
    }
    this.favorites.set(favs);
  }

  isFavorite(trackId: string): boolean {
    return this.favorites().has(trackId);
  }

  getFavoriteTracks(): Track[] {
    const favIds = this.favorites();
    // return this.mockTracks.filter((t) => favIds.has(t.id));
    return [];
  }

  formatDuration1(seconds: number): string {
    debugger;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }
  formatTime(seconds: number): string {
    const date = new Date(0);
    date.setSeconds(seconds);

    // Si le temps est inférieur à une heure, renvoie le format MM:SS
    if (this.audio.duration < 3600) {
      return date.toISOString().substr(14, 5); // Extrait le format MM:SS
    }

    // Sinon, renvoie le format HH:MM:SS
    return date.toISOString().substr(11, 8); // Extrait le format HH:MM:SS
  }
  gethistory(pageNumber: number, pageSize: number) {
    return this.SearchMorceaux("", 0, pageNumber, pageSize);
  }

  SearchMorceaux(
    input: string,
    idplylist: number,
    pageNumber: number,
    pageSize: number
  ) {
    let options = { headers: this.headers, withCredentials: true };
    let data = {};
    //return this.http.get(  environment.serverBase+  'api/morceau/GetlistAudio', data);
    return this.http.get(
      environment.serverBase +
        "/SearchMorceaux?input=" +
        input +
        "&idplylist=" +
        idplylist +
        "&pageNumber=" +
        pageNumber +
        "&pageSize=" +
        pageSize,
      data
    );
  }
}
