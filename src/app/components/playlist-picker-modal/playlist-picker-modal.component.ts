import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { ModalController, ToastController } from "@ionic/angular";
import { Track, playlistObj, TrackInfo } from "../../interfaces/app.interfaces";
import { PlaylistService } from "../../services/playlist.service";
@Component({
  selector: "app-playlist-picker-modal",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./playlist-picker-modal.component.html",
  styleUrls: ["./playlist-picker-modal.component.scss"],
})
export class PlaylistPickerModalComponent implements OnInit {
  playlists: playlistObj[] = [];
  track: Track | null = null;

  constructor(
    private modalController: ModalController,
    private toastController: ToastController,
    public playlistService: PlaylistService
  ) {}

  ngOnInit() {
    this.playlists = this.playlistService.playlists;
  }

  async selectPlaylist(playlist: playlistObj) {
    if (!this.track) return;

    const toast = await this.toastController.create({
      message: `Added to "${playlist.name}"`,
      duration: 2000,
      position: "bottom",
      color: "dark",
      buttons: [
        {
          text: "Close",
          role: "cancel",
        },
      ],
    });

    await toast.present();
    await this.modalController.dismiss({ playlistId: playlist.id });
  }

  dismiss() {
    this.modalController.dismiss();
  }
}
