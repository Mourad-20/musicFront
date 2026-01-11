import { Injectable, signal, computed } from "@angular/core";
import { playlistObj, Track } from "../interfaces/app.interfaces";
import { firstValueFrom, tap } from "rxjs";
import {
  HttpClient,
  HttpErrorResponse,
  HttpHeaders,
} from "@angular/common/http";
import { environment } from "../../environments/environment";
@Injectable({
  providedIn: "root",
})
export class PlaylistService {
  private headers = new HttpHeaders({ "Content-Type": "application/json" });
  //playlists: playlistObj[] = [];
  private _playlists = signal<playlistObj[]>([]);
  queuelistVMs: any[] = [];
  idFavorie: number = 0;
  playlistSelected: playlistObj | any;
  constructor(private http: HttpClient) {}
  //////////////////////////////
  // expose playlists
  playlists = computed(() => this._playlists());

  // playlists visibles (logic هنا)

  visiblePlaylists(showFavorites: boolean) {
    debugger;
    return (
      computed(() =>
        this._playlists().filter((p: playlistObj) => {
          if (p.name === "History") return false;
          if (p.id === this.idFavorie) return showFavorites;
          return true;
        })
      ) || []
    );
  }

  // condition favorites
  //showFavorites = signal<boolean>(false);

  // ---------- CRUD ----------

  setPlaylists(list: playlistObj[]) {
    this._playlists.set(list);
  }

  addPlaylist(playlist: playlistObj) {
    this._playlists.update((p: any) => [...p, playlist]);
  }

  updatePlaylist(id: number, data: Partial<playlistObj>) {
    this._playlists.update((list: playlistObj[]) =>
      list.map((p) => (p.id === id ? { ...p, ...data } : p))
    );
  }

  deletePlaylist(id: number) {
    this._playlists.update((list: playlistObj[]) =>
      list.filter((p) => p.id !== id)
    );
  }

  ////////////////////////////////////////////////////////////////////////////

  setQueuelistVMs(queuelists: any[]): void {
    this.queuelistVMs = queuelists;
  }

  setIdFavorie(id: number): void {
    this.idFavorie = id;
  }
  public addtofavories(item: Track) {
    this._addMorceauPlaylist(this.idFavorie, item).subscribe((res: any) => {});
  }
  _addMorceauPlaylist(idplaylist: number, track: Track) {
    const value = { idplylist: idplaylist, morceauVM: track };
    const options = { headers: this.headers, withCredentials: true };

    return this.http
      .post<boolean>(environment.serverBase + "/AddMorceauPlaylist", value)
      .pipe(
        tap((success: boolean) => {
          if (success) {
            // update frontend signal
            this._playlists.update((playlists: any[]) =>
              playlists.map((p) => {
                if (p.id !== idplaylist) return p;

                return {
                  ...p,
                  tracks: [...p.tracks, track], // ajouter track
                };
              })
            );
          }
        })
      );
  }
  _addtofavories(track: Track) {
    let options = { headers: this.headers, withCredentials: true };
    return this.http.post(environment.serverBase + "/addToFavorie", track);
  }
  /*getPlaylistPlayById(id: number): Playlistplay | undefined {
    return this.playlists.find((p) => p.id === id);
  }*/
  async getPlaylistById(id: number): Promise<playlistObj | undefined> {
    const playlist = this.playlists().find((p: any) => p.id === id);
    if (!playlist) return undefined;
    const res: any = await firstValueFrom(this.getMorceauPyliste(id));
    playlist.queue = res["morceauVMs"];
    return playlist;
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
}
