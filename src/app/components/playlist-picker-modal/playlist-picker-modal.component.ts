import { Component, OnInit, Input, Signal } from "@angular/core";
import { CommonModule } from "@angular/common";
import { IonicModule, ModalController, ToastController } from "@ionic/angular";
import { Track, playlistObj, TrackInfo } from "../../interfaces/app.interfaces";
import { PlaylistService } from "../../services/playlist.service";

@Component({
  selector: "app-playlist-picker-modal",
  standalone: true,
  imports: [CommonModule, IonicModule],
  templateUrl: "./playlist-picker-modal.component.html",
  styleUrls: ["./playlist-picker-modal.component.scss"],
})
export class PlaylistPickerModalComponent implements OnInit {
  playlists!: Signal<playlistObj[]>;
  @Input() track: Track | any;

  constructor(
    private modalController: ModalController,
    private toastController: ToastController,
    public playlistService: PlaylistService
  ) {}

  ngOnInit() {
    this.playlists = this.playlistService.visiblePlaylists(true);
  }
  addtoPlaylist(idpalylist: number) {
    debugger;
    this.playlistService
      ._addMorceauPlaylist(idpalylist, this.track)
      .subscribe((res: any) => {});
  }
  async selectPlaylist(playlist: playlistObj) {
    debugger;
    if (!this.track) return;
    this.addtoPlaylist(playlist.id);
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
