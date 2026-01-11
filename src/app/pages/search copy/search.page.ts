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

  onSearchChange(): void {
    const query = this.searchQuery().toLowerCase();

    if (!query) {
      this.filteredTracks.set([]);
      this.filteredPlaylists.set([]);
      return;
    }

    const tracks = this.musicService.getTracks().filter(
      (track) => track.title.toLowerCase().includes(query)
      // track.artist.toLowerCase().includes(query) ||
      //track.album.toLowerCase().includes(query)
    );

    const playlists = this.musicService.getPlaylists().filter(
      (playlist) => playlist.name.toLowerCase().includes(query)
      //playlist.description.toLowerCase().includes(query)
    );

    this.filteredTracks.set(tracks);
    this.filteredPlaylists.set(playlists);
  }
}
