package com.guseva.conference_system.entity;

public enum ApplicationStatus {
    SUBMITTED, // подана
    CHANGED,   // изменена автором после подачи или доработки
    REVISION,  // отправлена организатором на доработку
    APPROVED,  // утверждена
    REJECTED,  // отклонена
    WITHDRAWN  // отозвана
}