import { Injectable } from '@angular/core';
import { Match } from '../models/match.model';

@Injectable({
  providedIn: 'root'
})
export class MatchService {
   constructor() {}

  // =========================
  // 🟢 CURRENT MATCH
  // =========================
  saveCurrentMatch(match: any) {
    localStorage.setItem('currentMatch', JSON.stringify(match));
  }

  getCurrentMatch() {
    const data = localStorage.getItem('currentMatch');
    return data ? JSON.parse(data) : null;
  }

  clearMatch() {
    localStorage.removeItem('currentMatch');
  }

  // =========================
  // 📜 MATCH HISTORY
  // =========================
  saveMatchToHistory(match: any) {

    let history = JSON.parse(localStorage.getItem('matchHistory') || '[]');

    const matchData = {
      ...match,
      date: new Date().toLocaleString()
    };

    history.unshift(matchData);

    history = history.slice(0, 10);

    localStorage.setItem('matchHistory', JSON.stringify(history));
  }

  getMatchHistory() {
    return JSON.parse(localStorage.getItem('matchHistory') || '[]');
  }

  deleteHistory(index: number) {
    let history = this.getMatchHistory();
    history.splice(index, 1);
    localStorage.setItem('matchHistory', JSON.stringify(history));
  }

  clearHistory() {
    localStorage.removeItem('matchHistory');
  }
}
