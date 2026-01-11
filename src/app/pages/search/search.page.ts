import { Component, signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { IonicModule } from "@ionic/angular";
import { MusicService } from "../../services/music.service";
import { Playlist } from "../../models/track.model";
import { TrackItemComponent } from "../../components/track-item/track-item.component";
import { PlaylistCardComponent } from "../../components/playlist-card/playlist-card.component";
import { IconSearchComponent } from "../../components/icons/icons.components";
import { Track, playlistObj, TrackInfo } from "../../interfaces/app.interfaces";
@Component({
  selector: "app-search",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonicModule,
    TrackItemComponent,
    PlaylistCardComponent,
    IconSearchComponent,
  ],
  templateUrl: "./search.page.html",
  styleUrls: ["./search.page.scss"],
})
export class SearchPage {
  searchQuery = signal("");
  filteredTracks = signal<Track[]>([]);
  filteredPlaylists = signal<playlistObj[]>([]);
  loadingsearch = signal(false);
  timeout: any;
  nextKey: string = "";
  isLoadingMore = false;
  genres = [
    { name: "Pop", color: "#e13300" },
    { name: "Hip-Hop", color: "#ba5d07" },
    { name: "Rock", color: "#dc148c" },
    { name: "Latin", color: "#8d67ab" },
    { name: "Electronic", color: "#1e3264" },
    { name: "R&B", color: "#af2896" },
    { name: "Jazz", color: "#27856a" },
    { name: "Country", color: "#8d67ab" },
  ];

  constructor(private musicService: MusicService) {}
  youtubeUrlRegex: RegExp =
    /^(https?:\/\/)?(www\.)?(youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|watch\?v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})(\?.*)?$/;

  checkYouTubeUrl(url: string) {
    var y = this.youtubeUrlRegex.test(url);
    return this.youtubeUrlRegex.test(url);
  }
  onSearchChange1(): void {
    const query = this.searchQuery().toLowerCase();

    if (!query) {
      this.filteredTracks.set([]);
      return;
    }

    //const tracks = this.filteredTracks.set(tracks); //result of search by query

    /*const playlists = this.musicService.getPlaylists().filter(
      (playlist) => playlist.name.toLowerCase().includes(query)
      //playlist.description.toLowerCase().includes(query)
    );*/

    //this.filteredPlaylists.set(playlists);
  }
  onSearchChange(): void {
    const input = this.searchQuery().trim();

    if (!input) {
      this.filteredTracks.set([]);
      // this.TrackSService.playlistsearch = [];
      return;
    }

    this.loadingsearch.set(true);
    //this.togglesearchdisply(1);

    clearTimeout(this.timeout);

    let request$;
    let input$ = input;
    if (
      this.checkYouTubeUrl(input) &&
      this.musicService.extractVideoId(input)
    ) {
      input$ = this.musicService.extractVideoId(input)!;
    }
    request$ = this.musicService.GetMorceausug(input$, "");

    request$.subscribe((res: any) => {
      this.timeout = setTimeout(() => {
        debugger;
        this.loadingsearch.set(false);
        this.filteredTracks.set(res.morceauDMs); // ✅ signal
        this.nextKey = res.nextToken;
      }, 500); // 500ms suffit (UX meilleure que 2s)
    });
  }
  nextPage(event: any) {
    if (this.isLoadingMore || !this.nextKey) {
      event.target.complete();
      return;
    }

    this.isLoadingMore = true;

    this.musicService
      .GetMorceausug(this.searchQuery(), this.nextKey)
      .subscribe({
        next: (res: any) => {
          this.filteredTracks.set([
            ...this.filteredTracks(),
            ...res.morceauDMs,
          ]);

          this.nextKey = res.nextToken || "";

          if (!this.nextKey) {
            event.target.disabled = true;
          }
        },
        complete: () => {
          this.isLoadingMore = false;
          event.target.complete();
        },
      });
  }
}
